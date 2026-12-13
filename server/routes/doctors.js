// ===================================================
// routes/doctors.js
// Hospitals, doctors, free slots and the symptom checker.
// (app.js already connected the database before these run.)
// ===================================================
const models = require("../models");
const DATA = require("../data");
const time = require("../time");

// ---------- Hospitals, specialties and areas ----------

// Changes a hospital from the database into what the browser expects ("id", not "_id").
function toHospitalInfo(hospital) {
  return {
    id: hospital._id,
    name: hospital.name,
    short: hospital.short,
    area: hospital.area,
    address: hospital.address,
    phone: hospital.phone,
    website: hospital.website,
    lat: hospital.lat,
    lng: hospital.lng
  };
}

// Lists every specialty only one time, from A to Z.
function listSpecialties(doctors) {
  const specialties = [];
  for (const doctor of doctors) {
    if (!specialties.includes(doctor.specialty)) {
      specialties.push(doctor.specialty);
    }
  }
  specialties.sort();
  return specialties;
}

// Sends the lists the website needs when it opens.
async function getMeta(req, res, next) {
  try {
    const hospitals = await models.Hospital.find({}).lean();
    const doctors = await models.Doctor.find({}).lean();

    const hospitalList = [];
    for (const hospital of hospitals) {
      hospitalList.push(toHospitalInfo(hospital));
    }

    res.json({ hospitals: hospitalList, specialties: listSpecialties(doctors), areas: DATA.areas });
  } catch (error) {
    next(error);
  }
}

// ---------- Doctors and their slots ----------

// Gets the slots from today to 6 days from now, in time order.
// "filter" adds more conditions, for example only one doctor.
async function findWeekSlots(filter) {
  const today = time.today();
  const lastDay = time.addDays(today, 6);
  filter.date = { $gte: today, $lte: lastDay };   // $gte means >=, $lte means <=
  return await models.Slot.find(filter).sort({ date: 1, time: 1 }).lean();
}

// For every doctor: counts the free slots and remembers the next free one.
function summariseFreeSlots(freeSlots) {
  const count = {};
  const next = {};
  for (const slot of freeSlots) {
    if (!time.isFuture(slot.date, slot.time)) {
      continue;
    }
    if (!count[slot.doctorId]) {
      count[slot.doctorId] = 0;
      // The slots are sorted, so the first one is the next free one.
      next[slot.doctorId] = { date: slot.date, time: slot.time };
    }
    count[slot.doctorId]++;
  }
  return { count: count, next: next };
}

// Changes a doctor from the database into what the browser expects.
function toDoctorInfo(doctor, free) {
  return {
    id: doctor._id,
    name: doctor.name,
    specialty: doctor.specialty,
    degree: doctor.degree,
    hospitalId: doctor.hospitalId,
    days: doctor.days,
    timeSource: doctor.timeSource,
    freeCount: free.count[doctor._id] || 0,
    nextFree: free.next[doctor._id] || null
  };
}

// Sends all doctors, with their number of free slots.
async function getDoctors(req, res, next) {
  try {
    const doctors = await models.Doctor.find({}).lean();
    const freeSlots = await findWeekSlots({ booked: false });
    const free = summariseFreeSlots(freeSlots);

    const list = [];
    for (const doctor of doctors) {
      list.push(toDoctorInfo(doctor, free));
    }
    res.json({ doctors: list });
  } catch (error) {
    next(error);
  }
}

// Sends the slots of one doctor for 7 days, and says which can still be booked.
async function getDoctorSlots(req, res, next) {
  try {
    const doctor = await models.Doctor.findOne({ _id: req.params.id }).lean();
    if (!doctor) {
      return res.status(404).json({ error: "Doctor not found." });
    }

    const slots = await findWeekSlots({ doctorId: doctor._id });
    const list = [];
    for (const slot of slots) {
      list.push({
        id: slot._id,
        date: slot.date,
        time: slot.time,
        available: !slot.booked && time.isFuture(slot.date, slot.time)
      });
    }
    res.json({ slots: list });
  } catch (error) {
    next(error);
  }
}

// ---------- Symptom checker ----------

// Checks if the text has any emergency words.
function isEmergency(lowerText) {
  for (const word of DATA.emergency) {
    if (lowerText.includes(word)) {
      return true;
    }
  }
  return false;
}

// Gives the first of these words that is in the text ("" if none is).
function findMatchedWord(lowerText, words) {
  for (const word of words) {
    if (lowerText.includes(word)) {
      return word;
    }
  }
  return "";
}

// Looks for some words in the symptoms. It does not say what disease it is,
// it only says which kind of doctor to see.
function checkSymptoms(text) {
  // We add a space at both ends, so " ear " does not match "heart".
  const lowerText = " " + text.toLowerCase() + " ";

  const specialties = [];
  for (const rule of DATA.rules) {
    const word = findMatchedWord(lowerText, rule.words);
    if (word !== "") {
      specialties.push({ name: rule.specialty, word: word.trim() });
    }
  }

  return { emergency: isEmergency(lowerText), specialties: specialties };
}

// Takes the patient's symptom text and sends back the suggestion.
async function postSymptoms(req, res, next) {
  try {
    const text = String(req.body.text || "").trim();
    if (text.length < 3) {
      return res.status(400).json({ error: "Please write your symptoms in a few words." });
    }
    res.json(checkSymptoms(text));
  } catch (error) {
    next(error);
  }
}

// Connects each address to its function. app.js calls this.
module.exports = function (app) {
  app.get("/api/meta", getMeta);
  app.get("/api/doctors", getDoctors);
  app.get("/api/doctors/:id/slots", getDoctorSlots);
  app.post("/api/symptoms", postSymptoms);
};
