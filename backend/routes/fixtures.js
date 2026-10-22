const express = require('express');
const router = express.Router();
const mongoose = require('mongoose');
const Fixture = require('../models/Fixture');
const Team = require('../models/Team');
const requireAuth = require('../middleware/requireAuth');
const { verifyGroupOwnership } = require('./groups');
const { generateRoundRobin } = require('../utils/roundRobin');

router.use(requireAuth);

// Helper to verify fixture ownership
async function verifyFixtureOwnership(fixtureId, userId) {
  if (!mongoose.Types.ObjectId.isValid(fixtureId)) return null;
  const fixture = await Fixture.findById(fixtureId);
  if (!fixture) return null;

  const verified = await verifyGroupOwnership(fixture.group, userId);
  if (!verified) return null;

  return { fixture, group: verified.group, pool: verified.pool };
}

// GET /api/groups/:groupId/fixtures - List fixtures for a group
router.get('/group/:groupId', async (req, res, next) => {
  try {
    const { groupId } = req.params;
    const verified = await verifyGroupOwnership(groupId, req.user._id);
    if (!verified) {
      return res.status(404).json({ error: 'Group not found' });
    }

    const fixtures = await Fixture.find({ group: groupId })
      .populate('homeTeam', 'name')
      .populate('awayTeam', 'name')
      .sort({ round: 1, createdAt: 1 })
      .lean();

    res.json(fixtures.map(f => ({ ...f, id: f._id })));
  } catch (err) {
    next(err);
  }
});

// POST /api/groups/:groupId/fixtures/generate - Generate round-robin fixtures
router.post('/group/:groupId/generate', async (req, res, next) => {
  try {
    const { groupId } = req.params;
    const verified = await verifyGroupOwnership(groupId, req.user._id);
    if (!verified) {
      return res.status(404).json({ error: 'Group not found' });
    }

    const mode = req.body.mode === 'double' ? 'double' : 'single';
    const replace = Boolean(req.body.replace);

    const existingCount = await Fixture.countDocuments({ group: groupId });
    if (existingCount > 0 && !replace) {
      return res.status(400).json({
        error: 'Fixtures already exist for this group. Set replace to true to regenerate.'
      });
    }

    const teams = await Team.find({ group: groupId }).lean();
    if (teams.length < 2) {
      return res.status(400).json({
        error: 'At least 2 teams are required to generate fixtures'
      });
    }

    if (replace && existingCount > 0) {
      await Fixture.deleteMany({ group: groupId });
    }

    const rawFixtures = generateRoundRobin(teams, mode);
    const fixturesToInsert = rawFixtures.map(f => ({
      group: groupId,
      homeTeam: f.homeTeam,
      awayTeam: f.awayTeam,
      round: f.round,
      homeScore: null,
      awayScore: null
    }));

    const inserted = await Fixture.insertMany(fixturesToInsert);
    const populated = await Fixture.find({ _id: { $in: inserted.map(i => i._id) } })
      .populate('homeTeam', 'name')
      .populate('awayTeam', 'name')
      .sort({ round: 1, createdAt: 1 })
      .lean();

    res.status(201).json(populated.map(f => ({ ...f, id: f._id })));
  } catch (err) {
    next(err);
  }
});

// POST /api/groups/:groupId/fixtures - Add single manual fixture
router.post('/group/:groupId', async (req, res, next) => {
  try {
    const { groupId } = req.params;
    const verified = await verifyGroupOwnership(groupId, req.user._id);
    if (!verified) {
      return res.status(404).json({ error: 'Group not found' });
    }

    const { homeTeam, awayTeam } = req.body;
    let round = Number(req.body.round);
    if (!Number.isInteger(round) || round < 1) {
      round = 1;
    }

    if (!homeTeam || !awayTeam) {
      return res.status(400).json({ error: 'Both homeTeam and awayTeam IDs are required' });
    }

    if (String(homeTeam) === String(awayTeam)) {
      return res.status(400).json({ error: 'Home and away teams must be different' });
    }

    // Verify both teams belong to this group
    const [teamHome, teamAway] = await Promise.all([
      Team.findOne({ _id: homeTeam, group: groupId }),
      Team.findOne({ _id: awayTeam, group: groupId })
    ]);

    if (!teamHome || !teamAway) {
      return res.status(400).json({ error: 'One or both teams not found in this group' });
    }

    const matchName = typeof req.body.name === 'string'
      ? req.body.name.trim()
      : typeof req.body.matchName === 'string'
      ? req.body.matchName.trim()
      : '';

    const fixture = await Fixture.create({
      group: groupId,
      homeTeam,
      awayTeam,
      round,
      name: matchName,
      homeScore: null,
      awayScore: null
    });

    const populated = await Fixture.findById(fixture._id)
      .populate('homeTeam', 'name')
      .populate('awayTeam', 'name')
      .lean();

    res.status(201).json({ ...populated, id: populated._id });
  } catch (err) {
    next(err);
  }
});

// PATCH /api/fixtures/:id - Update fixture details (name, round)
router.patch('/:id', async (req, res, next) => {
  try {
    const verified = await verifyFixtureOwnership(req.params.id, req.user._id);
    if (!verified) {
      return res.status(404).json({ error: 'Fixture not found' });
    }

    if (req.body.name !== undefined) {
      verified.fixture.name = String(req.body.name).trim();
    }
    if (req.body.round !== undefined) {
      const r = Number(req.body.round);
      if (Number.isInteger(r) && r >= 1) {
        verified.fixture.round = r;
      }
    }

    await verified.fixture.save();

    const populated = await Fixture.findById(verified.fixture._id)
      .populate('homeTeam', 'name')
      .populate('awayTeam', 'name')
      .lean();

    res.json({ ...populated, id: populated._id });
  } catch (err) {
    next(err);
  }
});

// PATCH /api/fixtures/:id/score - Enter/update or clear score
router.patch('/:id/score', async (req, res, next) => {
  try {
    const verified = await verifyFixtureOwnership(req.params.id, req.user._id);
    if (!verified) {
      return res.status(404).json({ error: 'Fixture not found' });
    }

    const { homeScore, awayScore } = req.body;

    // Clearing score: both null
    if (homeScore === null && awayScore === null) {
      verified.fixture.homeScore = null;
      verified.fixture.awayScore = null;
    } else {
      // Must be non-negative integers
      const h = Number(homeScore);
      const a = Number(awayScore);

      if (
        homeScore === undefined || 
        awayScore === undefined || 
        !Number.isInteger(h) || 
        !Number.isInteger(a) || 
        h < 0 || 
        a < 0
      ) {
        return res.status(400).json({
          error: 'Scores must be non-negative integers, or both null to clear'
        });
      }

      verified.fixture.homeScore = h;
      verified.fixture.awayScore = a;
    }

    await verified.fixture.save();

    const populated = await Fixture.findById(verified.fixture._id)
      .populate('homeTeam', 'name')
      .populate('awayTeam', 'name')
      .lean();

    res.json({ ...populated, id: populated._id });
  } catch (err) {
    next(err);
  }
});

// DELETE /api/fixtures/:id - Delete single fixture
router.delete('/:id', async (req, res, next) => {
  try {
    const verified = await verifyFixtureOwnership(req.params.id, req.user._id);
    if (!verified) {
      return res.status(404).json({ error: 'Fixture not found' });
    }

    await Fixture.deleteOne({ _id: verified.fixture._id });
    res.json({ message: 'Fixture deleted successfully' });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
