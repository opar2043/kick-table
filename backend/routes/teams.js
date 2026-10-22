const express = require('express');
const router = express.Router();
const mongoose = require('mongoose');
const Team = require('../models/Team');
const Fixture = require('../models/Fixture');
const requireAuth = require('../middleware/requireAuth');
const { verifyGroupOwnership } = require('./groups');

router.use(requireAuth);

// Helper to verify team ownership
async function verifyTeamOwnership(teamId, userId) {
  if (!mongoose.Types.ObjectId.isValid(teamId)) return null;
  const team = await Team.findById(teamId);
  if (!team) return null;

  const verified = await verifyGroupOwnership(team.group, userId);
  if (!verified) return null;

  return { team, group: verified.group, pool: verified.pool };
}

// GET /api/groups/:groupId/teams - List teams in group
router.get('/group/:groupId', async (req, res, next) => {
  try {
    const { groupId } = req.params;
    const verified = await verifyGroupOwnership(groupId, req.user._id);
    if (!verified) {
      return res.status(404).json({ error: 'Group not found' });
    }

    const teams = await Team.find({ group: groupId }).sort({ name: 1 }).lean();
    res.json(teams.map(t => ({ ...t, id: t._id })));
  } catch (err) {
    next(err);
  }
});

// POST /api/groups/:groupId/teams - Add team to group
router.post('/group/:groupId', async (req, res, next) => {
  try {
    const { groupId } = req.params;
    const verified = await verifyGroupOwnership(groupId, req.user._id);
    if (!verified) {
      return res.status(404).json({ error: 'Group not found' });
    }

    const name = String(req.body.name || '').trim();
    if (!name) {
      return res.status(400).json({ error: 'Team name is required' });
    }

    const team = await Team.create({
      group: groupId,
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

// PATCH /api/teams/:id - Rename team
router.patch('/:id', async (req, res, next) => {
  try {
    const verified = await verifyTeamOwnership(req.params.id, req.user._id);
    if (!verified) {
      return res.status(404).json({ error: 'Team not found' });
    }

    const name = String(req.body.name || '').trim();
    if (!name) {
      return res.status(400).json({ error: 'Team name is required' });
    }

    verified.team.name = name;
    await verified.team.save();

    res.json({
      ...verified.team.toObject(),
      id: verified.team._id
    });
  } catch (err) {
    next(err);
  }
});

// DELETE /api/teams/:id - Delete team and cascade delete its fixtures
router.delete('/:id', async (req, res, next) => {
  try {
    const verified = await verifyTeamOwnership(req.params.id, req.user._id);
    if (!verified) {
      return res.status(404).json({ error: 'Team not found' });
    }

    const teamId = verified.team._id;
    // Cascade delete any fixtures involving this team
    await Fixture.deleteMany({
      $or: [{ homeTeam: teamId }, { awayTeam: teamId }]
    });

    await Team.deleteOne({ _id: teamId });

    res.json({ message: 'Team and associated fixtures deleted successfully' });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
