// ===================================================
// routes/staff.js
// The staff dashboard.
// ===================================================
const mongoose = require("mongoose");
const models = require("../models");
const time = require("../time");
const auth = require("../auth");
const seed = require("../seed");

// ---------- Small helpers ----------

// Makes a "lookup table", so we can find a doctor by the doctor's id.
function makeIdMap(list) {
  const map = {};
  for (const item of list) {
    map[item._id] = item;
  }
  return map;
}

// Lists only the ids of the doctors.
function listIds(doctors) {
  const ids = [];
  for (const doctor of doctors) {
    ids.push(doctor._id);
  }
  return ids;
}

// Builds one row of the staff table.
function toStaffRow(appointment, doctor) {
  return {
    id: String(appointment._id),
    date: appointment.date,
    time: appointment.time,
    status: appointment.status,
    patientName: appointment.patientName,
    phone: appointment.phone,
    doctorName: doctor.name || "",
    specialty: doctor.specialty || ""
  };
}

// ---------- The dashboard numbers ----------

// Counts the appointments by status, and today's bookings.
function countByStatus(appointments) {
  const numbers = { fillRate: 0, bookedToday: 0, booked: 0, completed: 0, missed: 0, rejected: 0, cancelled: 0 };
  for (const appointment of appointments) {
    numbers[appointment.status]++;
    if (appointment.status === "booked" && appointment.date === time.today()) {
      numbers.bookedToday++;
    }
  }
  return numbers;
}

// Counts the appointments of each specialty, for the bar chart.
// Cancelled and rejected ones are not counted.
function countBySpecialty(appointments, doctorById) {
  const totals = {};
  for (const appointment of appointments) {
    if (appointment.status === "cancelled" || appointment.status === "rejected") {
      continue;
    }

    let specialty = "Other";
    const doctor = doctorById[appointment.doctorId];
    if (doctor && doctor.specialty) {
      specialty = doctor.specialty;
    }

    if (!totals[specialty]) {
      totals[specialty] = 0;
    }
    totals[specialty]++;
  }
  return totals;
}

// Fill rate = how many of the coming slots (next 7 days) are booked, in percent.
async function getFillRate(doctorIds) {
  const today = time.today();
  const lastDay = time.addDays(today, 6);
  // $in means "one of these ids".
  const slots = await models.Slot.find({ doctorId: { $in: doctorIds }, date: { $gte: today, $lte: lastDay } }).lean();

  let totalSlots = 0;
  let bookedSlots = 0;
  for (const slot of slots) {
    if (time.isFuture(slot.date, slot.time)) {
      totalSlots++;
      if (slot.booked) {
        bookedSlots++;
      }
    }
  }

  if (totalSlots === 0) {
    return 0;   // we cannot divide by zero
  }
  return Math.round((bookedSlots / totalSlots) * 100);
}

// ---------- Routes ----------

// Sends the numbers and the appointments of one hospital.
async function getDashboard(req, res, next) {
  try {
    const hospitalId = String(req.query.hospital || "");
    const hospital = await models.Hospital.findOne({ _id: hospitalId }).lean();
    if (!hospital) {
      return res.status(404).json({ error: "Hospital not found." });
    }

    const doctors = await models.Doctor.find({ hospitalId: hospitalId }).lean();
    const doctorById = makeIdMap(doctors);
    const appointments = await models.Appointment.find({ hospitalId: hospitalId })
      .sort({ date: -1, time: -1 })   // newest first
      .lean();

    const numbers = countByStatus(appointments);
    numbers.fillRate = await getFillRate(listIds(doctors));

    const list = [];
    for (const appointment of appointments) {
      const doctor = doctorById[appointment.doctorId] || {};
      list.push(toStaffRow(appointment, doctor));
    }

    res.json({
      hospital: { id: hospital._id, name: hospital.name, address: hospital.address },
      numbers: numbers,
      bySpecialty: countBySpecialty(appointments, doctorById),
      appointments: list
    });
  } catch (error) {
    next(error);
  }
}

// Marks a booked appointment as completed, missed or rejected.
async function setStatus(req, res, next) {
  try {
    const id = req.params.id;
    const status = String(req.body.status || "");
    if (status !== "completed" && status !== "missed" && status !== "rejected") {
      return res.status(400).json({ error: "Unknown status." });
    }
    if (!mongoose.isValidObjectId(id)) {
      return res.status(404).json({ error: "Appointment not found." });
    }

    // Change it only if it is still "booked", so it cannot be changed two times.
    const appointment = await models.Appointment.findOneAndUpdate(
      { _id: id, status: "booked" },
      { $set: { status: status } },
      { new: true }
    ).lean();
    if (!appointment) {
      return res.status(400).json({ error: "This appointment was already updated." });
    }

    // A rejected slot becomes free again.
    if (status === "rejected") {
      await models.Slot.updateOne({ _id: appointment.slotId }, { $set: { booked: false } });
    }
    res.json({ ok: true });
  } catch (error) {
    next(error);
  }
}

// Deletes all bookings and makes new sample data (the "Reset demo data" button).
async function resetDemoData(req, res, next) {
  try {
    await seed.resetData();
    res.json({ ok: true });
  } catch (error) {
    next(error);
  }
}

// Connects each address to its function. app.js calls this.
// auth.requireStaff runs first, so only logged in staff get through.
module.exports = function (app) {
  app.get("/api/staff/dashboard", auth.requireStaff, getDashboard);
  app.patch("/api/staff/appointments/:id", auth.requireStaff, setStatus);
  app.post("/api/staff/reset", auth.requireStaff, resetDemoData);
};
