// ===================================================
// app.js
// This is the main server file.
// It shows the website (public folder) and answers the /api/... requests.
// ===================================================
const path = require("path");
const express = require("express");
const connectDB = require("./db");
const seed = require("./seed");

const app = express();

// Answers "yes, the server is running".
function checkHealth(req, res) {
  res.json({ ok: true });
}

// Runs before every other /api request: connect to the database
// and make sure the data is there.
async function prepareDatabase(req, res, next) {
  try {
    await connectDB();
    await seed.ensureData();
    next();   // go on to the route
  } catch (error) {
    next(error);
  }
}

// Answers when the /api address does not exist.
function unknownAddress(req, res) {
  res.status(404).json({ error: "Unknown API address." });
}

// Runs when any request has an error: write it in the terminal and tell the browser.
// Express knows this is the error function because it has 4 parameters.
function handleError(error, req, res, next) {
  console.error(error);
  let message = "Something went wrong on the server.";
  if (error.message) {
    message = error.message;
  }
  res.status(500).json({ error: message });
}

// The order below matters: Express runs these from top to bottom.

// So we can read the data that the browser sends.
app.use(express.json());

// Send the website files from the "public" folder.
app.use(express.static(path.join(__dirname, "..", "public")));

app.get("/api/health", checkHealth);
app.use("/api", prepareDatabase);

// All the routes are in separate files.
require("./routes/accounts")(app);
require("./routes/doctors")(app);
require("./routes/appointments")(app);
require("./routes/staff")(app);

app.use("/api", unknownAddress);
app.use(handleError);

module.exports = app;
