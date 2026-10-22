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

// GET /api/pools - List pools for current user with groupCount
router.get('/', async (req, res, next) => {
  try {
    const pools = await Pool.find({ user: req.user._id }).sort({ createdAt: -1 }).lean();
    
    // Attach group count for each pool
    const poolIds = pools.map(p => p._id);
    const groups = await Group.find({ pool: { $in: poolIds } }).lean();

    const groupCountMap = {};
    for (const g of groups) {
      const pid = g.pool.toString();
      groupCountMap[pid] = (groupCountMap[pid] || 0) + 1;
    }

    const result = pools.map(p => ({
      ...p,
      id: p._id,
      groupCount: groupCountMap[p._id.toString()] || 0
    }));

    res.json(result);
  } catch (err) {
    next(err);
  }
});

// POST /api/pools - Create new pool
router.post('/', async (req, res, next) => {
  try {
    const name = String(req.body.name || '').trim();
    if (!name) {
      return res.status(400).json({ error: 'Pool name is required' });
    }

    const pool = await Pool.create({
      user: req.user._id,
      name
    });

    res.status(201).json({
      ...pool.toObject(),
      id: pool._id,
      groupCount: 0
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/pools/:poolId/groups - List all groups for a pool
router.get('/:poolId/groups', async (req, res, next) => {
  try {
    const { poolId } = req.params;
    if (!mongoose.Types.ObjectId.isValid(poolId)) {
      return res.status(400).json({ error: 'Invalid pool ID' });
    }

    const pool = await Pool.findOne({ _id: poolId, user: req.user._id });
    if (!pool) {
      return res.status(404).json({ error: 'Pool not found' });
    }

    const groups = await Group.find({ pool: pool._id }).sort({ createdAt: 1 }).lean();
    const groupIds = groups.map(g => g._id);

    const [teams, fixtures] = await Promise.all([
      Team.find({ group: { $in: groupIds } }).lean(),
      Fixture.find({ group: { $in: groupIds } }).lean()
    ]);

    const result = groups.map(g => {
      const gIdStr = g._id.toString();
      const groupTeams = teams.filter(t => t.group.toString() === gIdStr);
      const groupFixtures = fixtures.filter(f => f.group.toString() === gIdStr);
      const playedCount = groupFixtures.filter(f => f.homeScore !== null && f.awayScore !== null).length;
      return {
        ...g,
        id: g._id,
        teamCount: groupTeams.length,
        fixtureCount: groupFixtures.length,
        playedCount
      };
    });

    res.json(result);
  } catch (err) {
    next(err);
  }
});

// POST /api/pools/:poolId/groups - Add group to pool
router.post('/:poolId/groups', async (req, res, next) => {
  try {
    const { poolId } = req.params;
    if (!mongoose.Types.ObjectId.isValid(poolId)) {
      return res.status(400).json({ error: 'Invalid pool ID' });
    }

    const pool = await Pool.findOne({ _id: poolId, user: req.user._id });
    if (!pool) {
      return res.status(404).json({ error: 'Pool not found' });
    }

    const name = String(req.body.name || '').trim();
    if (!name) {
      return res.status(400).json({ error: 'Group name is required' });
    }

    const group = await Group.create({
      pool: pool._id,
      name
    });

    res.status(201).json({
      ...group.toObject(),
      id: group._id,
      teamCount: 0,
      fixtureCount: 0,
      playedCount: 0
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/pools/:poolId/summary - Overview of pool, groups, leaders and stats
router.get('/:poolId/summary', async (req, res, next) => {
  try {
    const { poolId } = req.params;
    if (!mongoose.Types.ObjectId.isValid(poolId)) {
      return res.status(400).json({ error: 'Invalid pool ID' });
    }

    const pool = await Pool.findOne({ _id: poolId, user: req.user._id }).lean();
    if (!pool) {
      return res.status(404).json({ error: 'Pool not found' });
    }

    const groups = await Group.find({ pool: pool._id }).sort({ createdAt: 1 }).lean();
    const groupIds = groups.map(g => g._id);

    const [allTeams, allFixtures] = await Promise.all([
      Team.find({ group: { $in: groupIds } }).lean(),
      Fixture.find({ group: { $in: groupIds } }).lean()
    ]);

    let poolMatchesPlayed = 0;
    let poolTotalGoals = 0;
    let poolTotalMatches = allFixtures.length;

    const groupSummaries = groups.map(group => {
      const gIdStr = group._id.toString();
      const teams = allTeams.filter(t => t.group.toString() === gIdStr);
      const fixtures = allFixtures.filter(f => f.group.toString() === gIdStr);

      const standings = calculateStandings(teams, fixtures);

      poolMatchesPlayed += standings.playedFixtures;
      poolTotalGoals += standings.totalGoals;

      const progress = fixtures.length > 0 
        ? Math.round((standings.playedFixtures / fixtures.length) * 100) 
        : 0;

      return {
        id: group._id,
        _id: group._id,
        name: group.name,
        teamCount: teams.length,
        totalFixtures: fixtures.length,
        playedFixtures: standings.playedFixtures,
        progress,
        isComplete: standings.isComplete,
        topTeam: standings.topTeam,
        topStatus: standings.topStatus
      };
    });

    const averageGoalsPerMatch = poolMatchesPlayed > 0 
      ? Number((poolTotalGoals / poolMatchesPlayed).toFixed(2)) 
      : 0;

    res.json({
      pool: {
        ...pool,
        id: pool._id
      },
      groups: groupSummaries,
      totals: {
        totalGroups: groups.length,
        totalMatches: poolTotalMatches,
        matchesPlayed: poolMatchesPlayed,
        totalGoals: poolTotalGoals,
        averageGoalsPerMatch
      }
    });
  } catch (err) {
    next(err);
  }
});

// PATCH /api/pools/:id - Update pool name
router.patch('/:id', async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ error: 'Invalid pool ID' });
    }

    const name = String(req.body.name || '').trim();
    if (!name) {
      return res.status(400).json({ error: 'Pool name is required' });
    }

    const pool = await Pool.findOneAndUpdate(
      { _id: id, user: req.user._id },
      { name },
      { new: true }
    );

    if (!pool) {
      return res.status(404).json({ error: 'Pool not found' });
    }

    res.json({ ...pool.toObject(), id: pool._id });
  } catch (err) {
    next(err);
  }
});

// POST /api/pools/:id/duplicate - Duplicate pool with groups and teams (no fixtures or scores)
router.post('/:id/duplicate', async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ error: 'Invalid pool ID' });
    }

    const sourcePool = await Pool.findOne({ _id: id, user: req.user._id });
    if (!sourcePool) {
      return res.status(404).json({ error: 'Pool not found' });
    }

    // Create cloned pool
    const newPool = await Pool.create({
      user: req.user._id,
      name: `${sourcePool.name} (Copy)`
    });

    // Find and clone groups
    const sourceGroups = await Group.find({ pool: sourcePool._id });
    for (const sGroup of sourceGroups) {
      const newGroup = await Group.create({
        pool: newPool._id,
        name: sGroup.name
      });

      // Find and clone teams
      const sourceTeams = await Team.find({ group: sGroup._id });
      if (sourceTeams.length > 0) {
        const newTeamsData = sourceTeams.map(t => ({
          group: newGroup._id,
          name: t.name
        }));
        await Team.insertMany(newTeamsData);
      }
    }

    res.status(201).json({
      ...newPool.toObject(),
      id: newPool._id,
      groupCount: sourceGroups.length
    });
  } catch (err) {
    next(err);
  }
});

// DELETE /api/pools/:id - Cascade delete pool, groups, teams, fixtures
router.delete('/:id', async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ error: 'Invalid pool ID' });
    }

    const pool = await Pool.findOne({ _id: id, user: req.user._id });
    if (!pool) {
      return res.status(404).json({ error: 'Pool not found' });
    }

    const groups = await Group.find({ pool: pool._id });
    const groupIds = groups.map(g => g._id);

    if (groupIds.length > 0) {
      await Fixture.deleteMany({ group: { $in: groupIds } });
      await Team.deleteMany({ group: { $in: groupIds } });
      await Group.deleteMany({ _id: { $in: groupIds } });
    }

    await Pool.deleteOne({ _id: pool._id });

    res.json({ message: 'Pool and all associated groups, teams, and fixtures deleted successfully' });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
