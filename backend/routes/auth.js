const express = require('express');
const router = express.Router();
const User = require('../models/User');
const requireAuth = require('../middleware/requireAuth');
const { hashPassword, verifyPassword, generateToken, hashToken } = require('../utils/password');

// POST /api/auth/register
router.post('/register', async (req, res, next) => {
  try {
    const rawEmail = typeof req.body.email === 'string' ? req.body.email : '';
    const normalizedEmail = rawEmail.trim().toLowerCase();
    const rawName = typeof req.body.name === 'string' ? req.body.name : '';
    const password = typeof req.body.password === 'string' ? req.body.password : '';

    if (!normalizedEmail) {
      return res.status(400).json({ error: 'Email is required' });
    }

    const existing = await User.findOne({ email: normalizedEmail });
    if (existing) {
      return res.status(400).json({ error: 'Email already registered' });
    }

    const { hash, salt } = hashPassword(password);
    const token = generateToken();
    const tokenHash = hashToken(token);

    const user = await User.create({
      name: rawName.trim(),
      email: normalizedEmail,
      passwordHash: hash,
      salt,
      tokenHash
    });

    res.status(201).json({
      user: {
        id: user._id,
        name: user.name,
        email: user.email
      },
      token
    });
  } catch (err) {
    next(err);
  }
});

// POST /api/auth/login
router.post('/login', async (req, res, next) => {
  try {
    const rawEmail = typeof req.body.email === 'string' ? req.body.email : '';
    const normalizedEmail = rawEmail.trim().toLowerCase();
    const password = typeof req.body.password === 'string' ? req.body.password : '';

    const user = await User.findOne({ email: normalizedEmail });
    if (!user) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    const isValid = verifyPassword(password, user.passwordHash, user.salt);
    if (!isValid) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    const token = generateToken();
    user.tokenHash = hashToken(token);
    await user.save();

    res.json({
      user: {
        id: user._id,
        name: user.name,
        email: user.email
      },
      token
    });
  } catch (err) {
    next(err);
  }
});

// POST /api/auth/logout
router.post('/logout', requireAuth, async (req, res, next) => {
  try {
    req.user.tokenHash = null;
    await req.user.save();
    res.json({ message: 'Logged out successfully' });
  } catch (err) {
    next(err);
  }
});

// GET /api/auth/me
router.get('/me', requireAuth, (req, res) => {
  res.json({
    user: {
      id: req.user._id,
      name: req.user.name,
      email: req.user.email
    }
  });
});

// PATCH /api/auth/me
router.patch('/me', requireAuth, async (req, res, next) => {
  try {
    if (req.body.name !== undefined) {
      req.user.name = String(req.body.name || '').trim();
      await req.user.save();
    }
    res.json({
      user: {
        id: req.user._id,
        name: req.user.name,
        email: req.user.email
      }
    });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
