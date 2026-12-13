// ===================================================
// routes/appointments.js
// Book a slot, see my appointments, cancel.
// ===================================================
const mongoose = require("mongoose");
const models = require("../models");
const time = require("../time");
const auth = require("../auth");

// Adds the doctor name and hospital name to every appointment.
async function withNames(appointments) {
  const doctors = await models.Doctor.find({}).lean();
  const hospitals = await models.Hospital.find({}).lean();

  // So we can find a doctor or hospital by its id.
  const doctorById = {};
  for (let i = 0; i < doctors.length; i++) {
    doctorById[doctors[i]._id] = doctors[i];
  }
  const hospitalById = {};
  for (let i = 0; i < hospitals.length; i++) {
    hospitalById[hospitals[i]._id] = hospitals[i];
  }

  const result = [];
  for (let i = 0; i < appointments.length; i++) {
    const a = appointments[i];
    const doctor = doctorById[a.doctorId] || {};
    const hospital = hospitalById[a.hospitalId] || {};

    result.push({
      id: String(a._id),
      date: a.date,
      time: a.time,
      status: a.status,
      patientName: a.patientName,
      phone: a.phone,
      doctorName: doctor.name || "",
      specialty: doctor.specialty || "",
      hospitalName: hospital.name || "",
      hospitalAddress: hospital.address || "",
      upcoming: a.status === "booked" && time.isFuture(a.date, a.time)
    });
  }
  return result;
}

module.exports = function (app) {

  // ----- Book a slot -----
  app.post("/api/appointments", auth.requirePatient, async function (req, res, next) {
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

      // How we stop two people booking the same slot:
      // find the slot only if it is still free, and mark it booked in ONE step.
      // So only one person can get it.
      const taken = await models.Slot.findOneAndUpdate(
        { _id: slotId, booked: false },
        { $set: { booked: true } },
        { new: true }
      ).lean();
      if (!taken) {
        return res.status(409).json({ error: "Sorry, someone just booked this slot. Please pick another time." });
      }

      // Now save the appointment.
      const doctor = await models.Doctor.findOne({ _id: slot.doctorId }).lean();
      const appointment = await models.Appointment.create({
        slotId: slot._id,
        doctorId: slot.doctorId,
        hospitalId: doctor.hospitalId,
        date: slot.date,
        time: slot.time,
        patientName: patientName,
        phone: req.user.phone,
        userId: String(req.user._id),
        status: "booked"
      });

      const list = await withNames([appointment]);
      res.status(201).json({ appointment: list[0] });
    } catch (error) {
      next(error);
    }
  });

  // ----- My appointments -----
  app.get("/api/appointments/mine", auth.requirePatient, async function (req, res, next) {
    try {
      // -1 means newest first.
      const list = await models.Appointment.find({ userId: String(req.user._id) })
        .sort({ date: -1, time: -1 })
        .lean();
      res.json({ appointments: await withNames(list) });
    } catch (error) {
      next(error);
    }
  });

  // ----- Cancel -----
  app.patch("/api/appointments/:id/cancel", auth.requirePatient, async function (req, res, next) {
    try {
      const id = req.params.id;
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
      // Make the slot free again.
      await models.Slot.updateOne({ _id: appointment.slotId }, { $set: { booked: false } });
      res.json({ ok: true });
    } catch (error) {
      next(error);
    }
  });
};
