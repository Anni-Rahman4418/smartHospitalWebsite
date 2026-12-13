// ===================================================
// routes/appointments.js
// Book a slot, see my appointments, cancel.
// ===================================================
const mongoose = require("mongoose");
const models = require("../models");
const time = require("../time");
const auth = require("../auth");

// ---------- Small helpers ----------

// Makes a "lookup table", so we can find a doctor or hospital by its id.
function makeIdMap(list) {
  const map = {};
  for (const item of list) {
    map[item._id] = item;
  }
  return map;
}

// Builds the appointment information that we send to the browser.
function toAppointmentInfo(appointment, doctor, hospital) {
  return {
    id: String(appointment._id),
    date: appointment.date,
    time: appointment.time,
    status: appointment.status,
    patientName: appointment.patientName,
    phone: appointment.phone,
    doctorName: doctor.name || "",
    specialty: doctor.specialty || "",
    hospitalName: hospital.name || "",
    hospitalAddress: hospital.address || "",
    upcoming: appointment.status === "booked" && time.isFuture(appointment.date, appointment.time)
  };
}

// Adds the doctor name and hospital name to every appointment.
async function withNames(appointments) {
  const doctorById = makeIdMap(await models.Doctor.find({}).lean());
  const hospitalById = makeIdMap(await models.Hospital.find({}).lean());

  const result = [];
  for (const appointment of appointments) {
    const doctor = doctorById[appointment.doctorId] || {};
    const hospital = hospitalById[appointment.hospitalId] || {};
    result.push(toAppointmentInfo(appointment, doctor, hospital));
  }
  return result;
}

// ---------- Booking ----------

// How we stop two people booking the same slot:
// find the slot only if it is still free, and mark it booked in ONE step.
// So only one person can get it. Gives null if someone else was first.
async function takeSlot(slotId) {
  return await models.Slot.findOneAndUpdate(
    { _id: slotId, booked: false },     // only a slot that is still free
    { $set: { booked: true } },         // mark it booked in the same step
    { new: true }
  ).lean();
}

// Makes a slot free again, so another patient can book it.
async function freeSlot(slotId) {
  await models.Slot.updateOne({ _id: slotId }, { $set: { booked: false } });
}

// Saves the appointment after the slot was taken.
async function saveAppointment(slot, patientName, user) {
  const doctor = await models.Doctor.findOne({ _id: slot.doctorId }).lean();
  return await models.Appointment.create({
    slotId: slot._id,
    doctorId: slot.doctorId,
    hospitalId: doctor.hospitalId,
    date: slot.date,
    time: slot.time,
    patientName: patientName,
    phone: user.phone,
    userId: String(user._id),
    status: "booked"
  });
}

// ---------- Routes ----------

// Books a slot for the logged in patient.
async function bookAppointment(req, res, next) {
  try {
    const slotId = String(req.body.slotId || "");
    const patientName = String(req.body.patientName || "").trim();
    if (patientName.length < 2) {
      return res.status(400).json({ error: "Please write the patient's name." });
    }

    const slot = await models.Slot.findOne({ _id: slotId }).lean();
    if (!slot) {
      return res.status(404).json({ error: "This slot does not exist." });
    }
    if (!time.isFuture(slot.date, slot.time)) {
      return res.status(400).json({ error: "This time has already passed." });
    }

    // 409 means "Conflict": someone else got this slot.
    const taken = await takeSlot(slotId);
    if (!taken) {
      return res.status(409).json({ error: "Sorry, someone just booked this slot. Please pick another time." });
    }

    const appointment = await saveAppointment(slot, patientName, req.user);
    const list = await withNames([appointment]);
    res.status(201).json({ appointment: list[0] });
  } catch (error) {
    next(error);
  }
}

// Sends all appointments of the logged in patient.
async function getMyAppointments(req, res, next) {
  try {
    // -1 means newest first.
    const list = await models.Appointment.find({ userId: String(req.user._id) })
      .sort({ date: -1, time: -1 })
      .lean();
    res.json({ appointments: await withNames(list) });
  } catch (error) {
    next(error);
  }
}

// Cancels an appointment and frees its slot.
async function cancelAppointment(req, res, next) {
  try {
    const id = req.params.id;
    // A wrongly shaped id would make MongoDB give an error, so check it first.
    if (!mongoose.isValidObjectId(id)) {
      return res.status(404).json({ error: "Appointment not found." });
    }

    // A patient can only cancel their own appointment.
    const appointment = await models.Appointment.findOne({ _id: id, userId: String(req.user._id) }).lean();
    if (!appointment) {
      return res.status(404).json({ error: "Appointment not found." });
    }
    if (appointment.status !== "booked" || !time.isFuture(appointment.date, appointment.time)) {
      return res.status(400).json({ error: "This appointment can no longer be cancelled." });
    }

    await models.Appointment.updateOne({ _id: id }, { $set: { status: "cancelled" } });
    await freeSlot(appointment.slotId);
    res.json({ ok: true });
  } catch (error) {
    next(error);
  }
}

// Connects each address to its function. app.js calls this.
// auth.requirePatient runs first, so only a logged in patient gets through.
module.exports = function (app) {
  app.post("/api/appointments", auth.requirePatient, bookAppointment);
  app.get("/api/appointments/mine", auth.requirePatient, getMyAppointments);
  app.patch("/api/appointments/:id/cancel", auth.requirePatient, cancelAppointment);
};
