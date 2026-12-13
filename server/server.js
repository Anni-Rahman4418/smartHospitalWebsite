// ===================================================
// server.js
// Run this file to start the website on your computer.
// Then open http://localhost:3000
// ===================================================

// Reads the .env file (it has the database address), if there is one.
function loadSettings() {
  try {
    process.loadEnvFile();
  } catch (error) {
    // There is no .env file, that is okay.
  }
}

// Writes the website address in the terminal, so we know the server started.
function showStartMessage() {
  console.log("Smart Hospital is running at http://localhost:" + PORT);
}

loadSettings();   // must run before the app is loaded

const app = require("./app");
const PORT = process.env.PORT || 3000;

app.listen(PORT, showStartMessage);
