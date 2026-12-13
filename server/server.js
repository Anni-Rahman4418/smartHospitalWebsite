// ===================================================
// server.js
// Run this file to start the website on your computer.
// Then open http://localhost:3000
// ===================================================

// Read the .env file (it has the database address).
try {
  process.loadEnvFile();
} catch (error) {
  // There is no .env file, that is okay.
}

const app = require("./app");
const PORT = process.env.PORT || 3000;

app.listen(PORT, function () {
  console.log("Smart Hospital is running at http://localhost:" + PORT);
});
