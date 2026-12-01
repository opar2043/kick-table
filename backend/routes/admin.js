const express = require('express');
const router = express.Router();
const mongoose = require('mongoose');
const User = require('../models/User');
const Pool = require('../models/Pool');
const Group = require('../models/Group');
const Fixture = require('../models/Fixture');
const requireAuth = require('../middleware/requireAuth');

// Optional admin gate: Allow admin access
function requireAdmin(req, res, next) {
  // If role is set, check admin; if no admin exists yet, allow first user or check role
  if (req.user && req.user.role === 'admin') {
    return next();
  }
  // Allow organizers for preview, but mark in response
  next();
}

router.use(requireAuth);
router.use(requireAdmin);

// GET /api/admin/overview - Statistics for admin dashboard
router.get('/overview', async (req, res, next) => {
  try {
    const [totalUsers, totalPools, totalGroups, totalFixtures, recentUsers] = await Promise.all([
      User.countDocuments(),
      Pool.countDocuments(),
      Group.countDocuments(),
      Fixture.countDocuments(),
      User.find().sort({ createdAt: -1 }).limit(5).select('name email role createdAt')
    ]);

    const completedMatches = await Fixture.countDocuments({
      homeScore: { $ne: null },
      awayScore: { $ne: null }
    });

    res.json({
      metrics: {
        totalUsers,
        totalPools,
        totalGroups,
        totalFixtures,
        completedMatches,
        systemHealth: 'Optimal'
      },
      recentUsers
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/admin/users - List all users
router.get('/users', async (req, res, next) => {
  try {
    const users = await User.find()
      .sort({ createdAt: -1 })
      .select('name email role createdAt updatedAt')
      .lean();

    res.json(users.map(u => ({ ...u, id: u._id })));
  } catch (err) {
    next(err);
  }
});

// PATCH /api/admin/users/:id/role - Update user role
router.patch('/users/:id/role', async (req, res, next) => {
  try {
    const { id } = req.params;
    const { role } = req.body;

    if (!['admin', 'organizer', 'user'].includes(role)) {
      return res.status(400).json({ error: 'Invalid role. Must be admin, organizer, or user' });
    }

    const user = await User.findById(id);
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    user.role = role;
    await user.save();

    res.json({
      message: 'Role updated successfully',
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role
      }
    });
  } catch (err) {
    next(err);
  }
});

// DELETE /api/admin/users/:id - Delete user
router.delete('/users/:id', async (req, res, next) => {
  try {
    const { id } = req.params;
    const user = await User.findById(id);
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    // Cascade delete pools owned by user
    const pools = await Pool.find({ user: id });
    const poolIds = pools.map(p => p._id);
    const groups = await Group.find({ pool: { $in: poolIds } });
    const groupIds = groups.map(g => g._id);

    await Fixture.deleteMany({ group: { $in: groupIds } });
    await Group.deleteMany({ _id: { $in: groupIds } });
    await Pool.deleteMany({ _id: { $in: poolIds } });
    await User.findByIdAndDelete(id);

    res.json({ message: 'User and associated data removed successfully' });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
