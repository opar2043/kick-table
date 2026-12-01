const express = require('express');
const router = express.Router();
const mongoose = require('mongoose');
const Fixture = require('../models/Fixture');
const Group = require('../models/Group');
const Pool = require('../models/Pool');
const Team = require('../models/Team');
const requireAuth = require('../middleware/requireAuth');

// Helper to aggregate stats from fixtures
function aggregateLeaderboards(fixtures) {
  const scorersMap = {};
  const assistersMap = {};
  let totalGoals = 0;

  for (const fix of fixtures) {
    const homeTeamName = fix.homeTeam?.name || 'Home';
    const awayTeamName = fix.awayTeam?.name || 'Away';

    if (Array.isArray(fix.goals)) {
      for (const g of fix.goals) {
        totalGoals += 1;
        const scorer = (g.scorer || '').trim();
        const assister = (g.assister || '').trim();
        const teamName = g.team === 'away' ? awayTeamName : homeTeamName;

        if (scorer) {
          if (!scorersMap[scorer]) {
            scorersMap[scorer] = { player: scorer, team: teamName, goals: 0 };
          }
          scorersMap[scorer].goals += 1;
        }

        if (assister) {
          if (!assistersMap[assister]) {
            assistersMap[assister] = { player: assister, team: teamName, assists: 0 };
          }
          assistersMap[assister].assists += 1;
        }
      }
    }
  }

  const topScorers = Object.values(scorersMap).sort((a, b) => b.goals - a.goals);
  const topAssisters = Object.values(assistersMap).sort((a, b) => b.assists - a.assists);

  return {
    topScorers,
    topAssisters,
    totalGoals,
    totalMatches: fixtures.length
  };
}

// GET /api/stats/fixture/:fixtureId - Get single fixture stats
router.get('/fixture/:fixtureId', requireAuth, async (req, res, next) => {
  try {
    const { fixtureId } = req.params;
    if (!mongoose.Types.ObjectId.isValid(fixtureId)) {
      return res.status(400).json({ error: 'Invalid fixture ID' });
    }

    const fixture = await Fixture.findById(fixtureId)
      .populate('homeTeam', 'name')
      .populate('awayTeam', 'name')
      .populate('group', 'name pool')
      .lean();

    if (!fixture) {
      return res.status(404).json({ error: 'Fixture not found' });
    }

    res.json({
      ...fixture,
      id: fixture._id,
      referee: fixture.referee || '',
      goals: fixture.goals || []
    });
  } catch (err) {
    next(err);
  }
});

// PUT /api/stats/fixture/:fixtureId - Save match stats
router.put('/fixture/:fixtureId', requireAuth, async (req, res, next) => {
  try {
    const { fixtureId } = req.params;
    if (!mongoose.Types.ObjectId.isValid(fixtureId)) {
      return res.status(400).json({ error: 'Invalid fixture ID' });
    }

    const fixture = await Fixture.findById(fixtureId);
    if (!fixture) {
      return res.status(404).json({ error: 'Fixture not found' });
    }

    const { referee, goals, syncScores } = req.body;

    if (referee !== undefined) {
      fixture.referee = String(referee || '').trim();
    }

    if (Array.isArray(goals)) {
      fixture.goals = goals.map(g => ({
        scorer: String(g.scorer || '').trim(),
        assister: String(g.assister || '').trim(),
        minute: g.minute !== undefined && g.minute !== null && g.minute !== '' ? Number(g.minute) : null,
        team: g.team === 'away' ? 'away' : 'home'
      })).filter(g => g.scorer.length > 0);

      // If requested or if scores were not set yet, sync goals to homeScore & awayScore
      if (syncScores || (fixture.homeScore === null && fixture.awayScore === null && fixture.goals.length > 0)) {
        fixture.homeScore = fixture.goals.filter(g => g.team === 'home').length;
        fixture.awayScore = fixture.goals.filter(g => g.team === 'away').length;
      }
    }

    await fixture.save();

    const populated = await Fixture.findById(fixture._id)
      .populate('homeTeam', 'name')
      .populate('awayTeam', 'name')
      .lean();

    res.json({
      ...populated,
      id: populated._id,
      message: 'Match stats saved successfully'
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/stats/pool/:poolId - Get leaderboard across an entire pool
router.get('/pool/:poolId', requireAuth, async (req, res, next) => {
  try {
    const { poolId } = req.params;
    if (!mongoose.Types.ObjectId.isValid(poolId)) {
      return res.status(400).json({ error: 'Invalid pool ID' });
    }

    const groups = await Group.find({ pool: poolId }).select('_id');
    const groupIds = groups.map(g => g._id);

    const fixtures = await Fixture.find({ group: { $in: groupIds } })
      .populate('homeTeam', 'name')
      .populate('awayTeam', 'name')
      .lean();

    const stats = aggregateLeaderboards(fixtures);
    res.json(stats);
  } catch (err) {
    next(err);
  }
});

// GET /api/stats/group/:groupId - Get leaderboard for a single group
router.get('/group/:groupId', requireAuth, async (req, res, next) => {
  try {
    const { groupId } = req.params;
    if (!mongoose.Types.ObjectId.isValid(groupId)) {
      return res.status(400).json({ error: 'Invalid group ID' });
    }

    const fixtures = await Fixture.find({ group: groupId })
      .populate('homeTeam', 'name')
      .populate('awayTeam', 'name')
      .lean();

    const stats = aggregateLeaderboards(fixtures);
    res.json(stats);
  } catch (err) {
    next(err);
  }
});

module.exports = router;
