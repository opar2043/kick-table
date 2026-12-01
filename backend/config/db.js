const mongoose = require('mongoose');

let cachedConnection = null;

async function connectDB() {
  if (mongoose.connection.readyState >= 1) {
    return mongoose.connection;
  }

  if (cachedConnection) {
    return cachedConnection;
  }

  const uri = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/kicktable';
  try {
    cachedConnection = await mongoose.connect(uri, {
      serverSelectionTimeoutMS: 5000
    });
    console.log(`[Database] MongoDB connected successfully: ${cachedConnection.connection.host}`);
    return cachedConnection;
  } catch (err) {
    cachedConnection = null;
    console.error(`[Database] MongoDB connection error: ${err.message}`);
    console.error('[Database] Please provide your MONGODB_URI in backend/.env (supports local MongoDB or cloud MongoDB Atlas).');
    throw err;
  }
}

module.exports = connectDB;
