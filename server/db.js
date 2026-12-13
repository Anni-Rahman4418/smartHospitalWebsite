// ===================================================
// db.js
// Connects to the MongoDB database.
// We connect only one time and then use the same connection again.
// ===================================================
const mongoose = require("mongoose");

let connecting = null;   // remembers that we already started connecting

// Makes sure we are connected to the database before a request uses it.
async function connectDB() {
  // readyState 1 means we are already connected.
  if (mongoose.connection.readyState === 1) {
    return;
  }

  // The database address comes from the .env file (or from Vercel's settings).
  if (!process.env.MONGODB_URI) {
    throw new Error("The database is not connected yet: MONGODB_URI is missing (add it to the .env file).");
  }

  // Start connecting only if we did not start before.
  if (connecting === null) {
    connecting = mongoose.connect(process.env.MONGODB_URI);
  }

  try {
    await connecting;
  } catch (error) {
    connecting = null;   // so we can try again next time
    throw new Error("Cannot reach the database. Check MONGODB_URI and the database's network access.");
  }
}

module.exports = connectDB;
