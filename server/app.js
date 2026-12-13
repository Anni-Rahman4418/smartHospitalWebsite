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

// So we can read the data that the browser sends.
app.use(express.json());

// Send the website files from the "public" folder.
app.use(express.static(path.join(__dirname, "..", "public")));

// Just to check that the server is running.
app.get("/api/health", function (req, res) {
  res.json({ ok: true });
});

// Before any other /api request, connect to the database
// and make sure the data is there.
app.use("/api", async function (req, res, next) {
  try {
    await connectDB();
    await seed.ensureData();
    next();   // go on to the route
  } catch (error) {
    next(error);
  }
});

// All the routes are in separate files.
require("./routes/accounts")(app);
require("./routes/doctors")(app);
require("./routes/appointments")(app);
require("./routes/staff")(app);

// If the address is wrong.
app.use("/api", function (req, res) {
  res.status(404).json({ error: "Unknown API address." });
});

// If there is any error, show it here and tell the browser.
app.use(function (error, req, res, next) {
  console.error(error);
  let message = "Something went wrong on the server.";
  if (error.message) {
    message = error.message;
  }
  res.status(500).json({ error: message });
});

module.exports = app;
