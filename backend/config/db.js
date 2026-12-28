const mongoose = require('mongoose');

const connectDB = async () => {
  try {
    if (!process.env.MONGODB_URI) {
      console.warn('MONGODB_URI not set — starting in OFFLINE demo mode (frontend demo store will be used).');
      global.__DB_OFFLINE = true;
      return null;
    }
    const conn = await mongoose.connect(process.env.MONGODB_URI);
    console.log(`MongoDB Connected: ${conn.connection.host}`);
    global.__DB_OFFLINE = false;
    return conn;
  } catch (error) {
    // Do NOT crash the demo when MongoDB is unavailable (localhost/offline requirement).
    // The API still boots; routes return 503 with a helpful message and the
    // frontend automatically falls back to its offline demo store.
    console.error(`MongoDB Connection Error: ${error.message}`);
    console.warn('Starting API in OFFLINE demo mode — install/run MongoDB for full persistence.');
    global.__DB_OFFLINE = true;
    return null;
  }
};

module.exports = connectDB;
