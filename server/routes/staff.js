// ===================================================
// routes/staff.js
// The staff dashboard.
// ===================================================
const mongoose = require("mongoose");
const models = require("../models");
const time = require("../time");
const auth = require("../auth");
const seed = require("../seed");

module.exports = function (app) {

  // ----- Dashboard of one hospital -----
  app.get("/api/staff/dashboard", auth.requireStaff, async function (req, res, next) {
    try {
      await seed.ensureData();
      const hospitalId = String(req.query.hospital || "");
      const hospital = await models.Hospital.findOne({ _id: hospitalId }).lean();
      if (!hospital) {
        return res.status(404).json({ error: "Hospital not found." });
      }

      const doctors = await models.Doctor.find({ hospitalId: hospitalId }).lean();
      const doctorById = {};
      const doctorIds = [];
      for (let i = 0; i < doctors.length; i++) {
        doctorById[doctors[i]._id] = doctors[i];
        doctorIds.push(doctors[i]._id);
      }

      const appointments = await models.Appointment.find({ hospitalId: hospitalId })
        .sort({ date: -1, time: -1 })
        .lean();

      // Count the appointments.
      const numbers = { fillRate: 0, bookedToday: 0, booked: 0, completed: 0, missed: 0, rejected: 0, cancelled: 0 };
      const bySpecialty = {};
      const list = [];

      for (let i = 0; i < appointments.length; i++) {
        const a = appointments[i];

        let doctorName = "";
        let doctorSpecialty = "";
        if (doctorById[a.doctorId]) {
          doctorName = doctorById[a.doctorId].name;
          doctorSpecialty = doctorById[a.doctorId].specialty;
        }

        numbers[a.status]++;
        if (a.status === "booked" && a.date === time.today()) {
          numbers.bookedToday++;
        }

        // Cancelled and rejected are not counted for the specialty chart.
        if (a.status !== "cancelled" && a.status !== "rejected") {
          const key = doctorSpecialty || "Other";
          if (!bySpecialty[key]) {
            bySpecialty[key] = 0;
          }
          bySpecialty[key]++;
        }

        list.push({
          id: String(a._id),
          date: a.date,
          time: a.time,
          status: a.status,
          patientName: a.patientName,
          phone: a.phone,
          doctorName: doctorName,
          specialty: doctorSpecialty
        });
      }

      // Fill rate = how many of the coming slots are booked, in percent.
      const today = time.today();
      const lastDay = time.addDays(today, 6);
      const slots = await models.Slot.find({ doctorId: { $in: doctorIds }, date: { $gte: today, $lte: lastDay } }).lean();

      let totalSlots = 0;
      let bookedSlots = 0;
      for (let i = 0; i < slots.length; i++) {
        if (time.isFuture(slots[i].date, slots[i].time)) {
          totalSlots++;
          if (slots[i].booked) {
            bookedSlots++;
          }
        }
      }
      if (totalSlots > 0) {
        numbers.fillRate = Math.round((bookedSlots / totalSlots) * 100);
      }

      res.json({
        hospital: { id: hospital._id, name: hospital.name, address: hospital.address },
        numbers: numbers,
        bySpecialty: bySpecialty,
        appointments: list
      });
    } catch (error) {
      next(error);
    }
  });

  // ----- Mark as completed, missed or rejected -----
  app.patch("/api/staff/appointments/:id", auth.requireStaff, async function (req, res, next) {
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
  });

  // ----- Reset the demo data -----
  app.post("/api/staff/reset", auth.requireStaff, async function (req, res, next) {
    try {
      await seed.resetData();
      res.json({ ok: true });
    } catch (error) {
      next(error);
    }
  });
};
