const express = require('express');
const router = express.Router();
const mongoose = require('mongoose');
const Pool = require('../models/Pool');
const Group = require('../models/Group');
const Team = require('../models/Team');
const Fixture = require('../models/Fixture');
const requireAuth = require('../middleware/requireAuth');
const { calculateStandings } = require('../utils/standings');

router.use(requireAuth);

/**
 * Helper to check if a group belongs to the authenticated user.
 */
async function verifyGroupOwnership(groupId, userId) {
  if (!mongoose.Types.ObjectId.isValid(groupId)) return null;
  const group = await Group.findById(groupId);
  if (!group) return null;

  const pool = await Pool.findOne({ _id: group.pool, user: userId });
  if (!pool) return null;

  return { group, pool };
}

// GET /api/groups/:id - Get single group detail
router.get('/:id', async (req, res, next) => {
  try {
    const verified = await verifyGroupOwnership(req.params.id, req.user._id);
    if (!verified) {
      return res.status(404).json({ error: 'Group not found' });
    }
    const { group, pool } = verified;
    res.json({
      ...group.toObject(),
      id: group._id,
      poolId: pool._id,
      poolName: pool.name
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/groups/:groupId/teams - List all teams in group
router.get('/:groupId/teams', async (req, res, next) => {
  try {
    const verified = await verifyGroupOwnership(req.params.groupId, req.user._id);
    if (!verified) {
      return res.status(404).json({ error: 'Group not found' });
    }

    const teams = await Team.find({ group: verified.group._id }).sort({ name: 1 }).lean();
    res.json(teams.map(t => ({ ...t, id: t._id })));
  } catch (err) {
    next(err);
  }
});

// POST /api/groups/:groupId/teams - Add team to group
router.post('/:groupId/teams', async (req, res, next) => {
  try {
    const verified = await verifyGroupOwnership(req.params.groupId, req.user._id);
    if (!verified) {
      return res.status(404).json({ error: 'Group not found' });
    }

    const name = String(req.body.name || '').trim();
    if (!name) {
      return res.status(400).json({ error: 'Team name is required' });
    }

    const team = await Team.create({
      group: verified.group._id,
      name
    });

    res.status(201).json({
      ...team.toObject(),
      id: team._id
    });
  } catch (err) {
    next(err);
  }
});

// PATCH /api/groups/:id - Rename group
router.patch('/:id', async (req, res, next) => {
  try {
    const verified = await verifyGroupOwnership(req.params.id, req.user._id);
    if (!verified) {
      return res.status(404).json({ error: 'Group not found' });
    }

    const name = String(req.body.name || '').trim();
    if (!name) {
      return res.status(400).json({ error: 'Group name is required' });
    }

    verified.group.name = name;
    await verified.group.save();

    res.json({
      ...verified.group.toObject(),
      id: verified.group._id
    });
  } catch (err) {
    next(err);
  }
});

// DELETE /api/groups/:id - Cascade delete group, teams, and fixtures
router.delete('/:id', async (req, res, next) => {
  try {
    const verified = await verifyGroupOwnership(req.params.id, req.user._id);
    if (!verified) {
      return res.status(404).json({ error: 'Group not found' });
    }

    const { group } = verified;
    await Fixture.deleteMany({ group: group._id });
    await Team.deleteMany({ group: group._id });
    await Group.deleteOne({ _id: group._id });

    res.json({ message: 'Group, teams and fixtures deleted successfully' });
  } catch (err) {
    next(err);
  }
});

// GET /api/groups/:groupId/fixtures - List fixtures for a group
router.get('/:groupId/fixtures', async (req, res, next) => {
  try {
    const verified = await verifyGroupOwnership(req.params.groupId, req.user._id);
    if (!verified) {
      return res.status(404).json({ error: 'Group not found' });
    }

    const fixtures = await Fixture.find({ group: verified.group._id })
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
router.post('/:groupId/fixtures/generate', async (req, res, next) => {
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

    const { generateRoundRobin } = require('../utils/roundRobin');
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

// POST /api/groups/:groupId/fixtures - Add single manual match
router.post('/:groupId/fixtures', async (req, res, next) => {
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

    const [teamHome, teamAway] = await Promise.all([
      Team.findOne({ _id: homeTeam, group: groupId }),
      Team.findOne({ _id: awayTeam, group: groupId })
    ]);

    if (!teamHome || !teamAway) {
      return res.status(400).json({ error: 'One or both teams not found in this group' });
    }

    const fixture = await Fixture.create({
      group: groupId,
      homeTeam,
      awayTeam,
      round,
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

// GET /api/groups/:groupId/standings - Live points table, form, stats, leader/champion
router.get('/:groupId/standings', async (req, res, next) => {
  try {
    const verified = await verifyGroupOwnership(req.params.groupId, req.user._id);
    if (!verified) {
      return res.status(404).json({ error: 'Group not found' });
    }

    const { group } = verified;
    const [teams, fixtures] = await Promise.all([
      Team.find({ group: group._id }).sort({ name: 1 }).lean(),
      Fixture.find({ group: group._id })
        .populate('homeTeam', 'name')
        .populate('awayTeam', 'name')
        .sort({ round: 1, createdAt: 1 })
        .lean()
    ]);

    const standings = calculateStandings(teams, fixtures);

    res.json({
      groupId: group._id,
      groupName: group.name,
      ...standings
    });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
module.exports.verifyGroupOwnership = verifyGroupOwnership;
