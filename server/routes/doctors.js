// ===================================================
// routes/doctors.js
// Hospitals, doctors, free slots and the symptom checker.
// ===================================================
const models = require("../models");
const DATA = require("../data");
const time = require("../time");
const seed = require("../seed");

// Looks for some words in the symptoms. It does not say what disease it is,
// it only says which kind of doctor to see.
function checkSymptoms(text) {
  // We add a space at both ends, so " ear " does not match "heart".
  const lowerText = " " + text.toLowerCase() + " ";

  // Is it an emergency?
  let emergency = false;
  for (let i = 0; i < DATA.emergency.length; i++) {
    if (lowerText.includes(DATA.emergency[i])) {
      emergency = true;
    }
  }

  // Which specialists match?
  const specialties = [];
  for (let i = 0; i < DATA.rules.length; i++) {
    const rule = DATA.rules[i];
    for (let j = 0; j < rule.words.length; j++) {
      const word = rule.words[j];
      if (lowerText.includes(word)) {
        specialties.push({ name: rule.specialty, word: word.trim() });
        break;   // one word is enough
      }
    }
  }

  return { emergency: emergency, specialties: specialties };
}

module.exports = function (app) {

  // ----- Hospitals, specialties and areas -----
  app.get("/api/meta", async function (req, res, next) {
    try {
      await seed.ensureData();
      const hospitals = await models.Hospital.find({}).lean();
      const doctors = await models.Doctor.find({}).lean();

      const hospitalList = [];
      for (let i = 0; i < hospitals.length; i++) {
        const h = hospitals[i];
        hospitalList.push({
          id: h._id,
          name: h.name,
          short: h.short,
          area: h.area,
          address: h.address,
          phone: h.phone,
          website: h.website,
          lat: h.lat,
          lng: h.lng
        });
      }

      // Every specialty only one time.
      const specialties = [];
      for (let i = 0; i < doctors.length; i++) {
        if (!specialties.includes(doctors[i].specialty)) {
          specialties.push(doctors[i].specialty);
        }
      }
      specialties.sort();

      res.json({ hospitals: hospitalList, specialties: specialties, areas: DATA.areas });
    } catch (error) {
      next(error);
    }
  });

  // ----- All doctors, with their number of free slots -----
  app.get("/api/doctors", async function (req, res, next) {
    try {
      await seed.ensureData();
      const today = time.today();
      const lastDay = time.addDays(today, 6);

      const doctors = await models.Doctor.find({}).lean();
      const freeSlots = await models.Slot.find({ booked: false, date: { $gte: today, $lte: lastDay } })
        .sort({ date: 1, time: 1 })
        .lean();

      // Count the free slots of each doctor.
      const freeCount = {};
      const nextFree = {};
      for (let i = 0; i < freeSlots.length; i++) {
        const slot = freeSlots[i];
        if (!time.isFuture(slot.date, slot.time)) {
          continue;
        }
        if (!freeCount[slot.doctorId]) {
          freeCount[slot.doctorId] = 0;
          // The slots are sorted, so the first one is the next free one.
          nextFree[slot.doctorId] = { date: slot.date, time: slot.time };
        }
        freeCount[slot.doctorId]++;
      }

      const list = [];
      for (let i = 0; i < doctors.length; i++) {
        const d = doctors[i];
        list.push({
          id: d._id,
          name: d.name,
          specialty: d.specialty,
          degree: d.degree,
          hospitalId: d.hospitalId,
          days: d.days,
          timeSource: d.timeSource,
          freeCount: freeCount[d._id] || 0,
          nextFree: nextFree[d._id] || null
        });
      }
      res.json({ doctors: list });
    } catch (error) {
      next(error);
    }
  });

  // ----- The slots of one doctor for 7 days -----
  app.get("/api/doctors/:id/slots", async function (req, res, next) {
    try {
      await seed.ensureData();
      const doctor = await models.Doctor.findOne({ _id: req.params.id }).lean();
      if (!doctor) {
        return res.status(404).json({ error: "Doctor not found." });
      }

      const today = time.today();
      const lastDay = time.addDays(today, 6);
      const slots = await models.Slot.find({ doctorId: doctor._id, date: { $gte: today, $lte: lastDay } })
        .sort({ date: 1, time: 1 })
        .lean();

      const list = [];
      for (let i = 0; i < slots.length; i++) {
        const s = slots[i];
        list.push({
          id: s._id,
          date: s.date,
          time: s.time,
          available: !s.booked && time.isFuture(s.date, s.time)
        });
      }
      res.json({ slots: list });
    } catch (error) {
      next(error);
    }
  });

  // ----- Symptom checker -----
  app.post("/api/symptoms", async function (req, res, next) {
    try {
      const text = String(req.body.text || "").trim();
      if (text.length < 3) {
        return res.status(400).json({ error: "Please write your symptoms in a few words." });
      }
      res.json(checkSymptoms(text));
    } catch (error) {
      next(error);
    }
  });
};
