// ===================================================
// models.js
// This says what information we save in the database.
// ===================================================
const mongoose = require("mongoose");

// ---------- Hospital ----------
// The id is short, like "h1", "h2".
const hospitalSchema = new mongoose.Schema({
  _id: String,
  name: String,
  short: String,       // short name for the map
  area: String,
  address: String,
  phone: String,
  website: String,
  lat: Number,         // position on the map
  lng: Number
});

// ---------- Doctor ----------
const doctorSchema = new mongoose.Schema({
  _id: String,         // "d1", "d2"
  name: String,
  specialty: String,
  degree: String,
  hospitalId: String,
  days: [Number],      // 0 is Sunday ... 6 is Saturday
  start: String,       // first slot time, like "17:30"
  count: Number,       // how many slots
  step: Number,        // minutes between two slots
  timeSource: String   // "hospital" or "simulated"
});

// ---------- Slot ----------
// One time when a doctor can see one patient.
// The id is "doctor|date|time", so the same slot cannot be saved twice.
const slotSchema = new mongoose.Schema({
  _id: String,
  doctorId: String,
  date: String,        // "2026-12-14"
  time: String,        // "17:30"
  booked: { type: Boolean, default: false }
});

// ---------- Appointment ----------
const appointmentSchema = new mongoose.Schema({
  slotId: String,
  doctorId: String,
  hospitalId: String,
  date: String,
  time: String,
  patientName: String,
  phone: String,
  userId: String,      // who booked it ("" for fake bookings)
  status: { type: String, default: "booked" },   // booked, completed, missed, rejected, cancelled
  createdAt: { type: Date, default: Date.now }
});

// ---------- Patient account ----------
const userSchema = new mongoose.Schema({
  name: String,
  phone: { type: String, unique: true },   // used as the user ID
  area: String,
  passwordHash: String,                    // not the real password
  token: String,
  createdAt: { type: Date, default: Date.now }
});

// ---------- Staff account ----------
const staffSchema = new mongoose.Schema({
  name: String,
  email: { type: String, unique: true },
  passwordHash: String,
  token: String
});

module.exports = {
  Hospital: mongoose.model("Hospital", hospitalSchema),
  Doctor: mongoose.model("Doctor", doctorSchema),
  Slot: mongoose.model("Slot", slotSchema),
  Appointment: mongoose.model("Appointment", appointmentSchema),
  User: mongoose.model("User", userSchema),
  Staff: mongoose.model("Staff", staffSchema)
};
