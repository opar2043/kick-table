const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '.env') });
const express = require('express');
const cors = require('cors');
const mongoose = require('mongoose');
const connectDB = require('./config/db');
const errorHandler = require('./middleware/errorHandler');

// Route imports
const authRouter = require('./routes/auth');
const poolsRouter = require('./routes/pools');
const groupsRouter = require('./routes/groups');
const teamsRouter = require('./routes/teams');
const fixturesRouter = require('./routes/fixtures');
const statsRouter = require('./routes/stats');
const adminRouter = require('./routes/admin');

const app = express();

// Middleware
app.use(cors());
app.use(express.json());

// Auto-connect to database for incoming requests (vital in serverless environments)
app.use(async (req, res, next) => {
  try {
    await connectDB();
  } catch (err) {
    console.warn('[KickTable API] Database connection attempt failed:', err.message);
  }
  next();
});

// Root welcome endpoint
app.get('/', (req, res) => {
  const dbState = mongoose.connection.readyState;
  const states = ['disconnected', 'connected', 'connecting', 'disconnecting'];
  res.json({
    status: 'ok',
    app: 'KickTable API',
    database: states[dbState] || 'unknown',
    version: '1.0.0',
    documentation: 'Access API routes at /api/*'
  });
});

// Health check endpoint
app.get('/api/health', (req, res) => {
  const dbState = mongoose.connection.readyState;
  const states = ['disconnected', 'connected', 'connecting', 'disconnecting'];
  res.json({
    status: 'ok',
    app: 'KickTable API',
    database: states[dbState] || 'unknown',
    timestamp: new Date().toISOString()
  });
});

// Mount Routes
app.use('/api/auth', authRouter);
app.use('/api/pools', poolsRouter);
app.use('/api/groups', groupsRouter);
app.use('/api/teams', teamsRouter);
app.use('/api/fixtures', fixturesRouter);
app.use('/api/stats', statsRouter);
app.use('/api/admin', adminRouter);

// 404 Handler for undefined routes
app.use((req, res, next) => {
  res.status(404).json({ error: `Not found: ${req.method} ${req.originalUrl}` });
});

// Central Error Handler
app.use(errorHandler);

const PORT = process.env.PORT || 5001;

// Start server and connect to MongoDB
async function startServer() {
  const server = app.listen(PORT, '0.0.0.0', () => {
    console.log(`[KickTable API] Server running on http://0.0.0.0:${PORT}`);
  });

  try {
    await connectDB();
  } catch (err) {
    console.warn('[KickTable API] Running with database offline. Please configure MONGODB_URI in backend/.env');
  }

  return server;
}

// Only start the listening server when run directly (not in Vercel serverless functions)
if (!process.env.VERCEL) {
  startServer();
} else {
  // Eagerly connect in serverless
  connectDB().catch((err) => {
    console.warn('[KickTable API] Serverless cold start DB connection warning:', err.message);
  });
}

module.exports = app;
