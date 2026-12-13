// ===================================================
// seed.js
// Puts the first data into the database: hospitals, doctors,
// demo accounts, time slots and some example bookings.
// ===================================================
const models = require("./models");
const DATA = require("./data");
const time = require("./time");
const auth = require("./auth");

// ---------- Time slots ----------

// Makes one slot object. The id is "doctor|date|time", so it can never be saved twice.
function makeSlot(doctor, date, slotTime) {
  const id = doctor._id + "|" + date + "|" + slotTime;
  return { _id: id, doctorId: doctor._id, date: date, time: slotTime, booked: false };
}

// Makes all the slots of one doctor on one date.
// Example: start "17:00", count 3, step 20 gives 17:00, 17:20, 17:40.
function makeDoctorSlots(doctor, date) {
  const slots = [];
  for (let i = 0; i < doctor.count; i++) {
    const minutes = time.timeToMinutes(doctor.start) + i * doctor.step;
    slots.push(makeSlot(doctor, date, time.minutesToTime(minutes)));
  }
  return slots;
}

// Lists the slots of all doctors from firstDay to lastDay (0 means today).
// It only makes the list, it does not save anything.
function listSlots(doctors, firstDay, lastDay) {
  const today = time.today();
  const slots = [];

  for (let day = firstDay; day <= lastDay; day++) {
    const date = time.addDays(today, day);

    for (const doctor of doctors) {
      // Skip if the doctor does not come on this day.
      if (!doctor.days.includes(time.weekday(date))) {
        continue;
      }

      for (const slot of makeDoctorSlots(doctor, date)) {
        slots.push(slot);
      }
    }
  }
  return slots;
}

// Keeps only the slots that are not in the database yet, so we never add one twice.
async function findMissingSlots(slots) {
  const ids = [];
  for (const slot of slots) {
    ids.push(slot._id);
  }

  // Ask the database which of these ids are already saved.
  const savedSlots = await models.Slot.find({ _id: { $in: ids } }).lean();
  const savedIds = [];
  for (const slot of savedSlots) {
    savedIds.push(slot._id);
  }

  const missing = [];
  for (const slot of slots) {
    if (!savedIds.includes(slot._id)) {
      missing.push(slot);
    }
  }
  return missing;
}

// Saves the new slots from firstDay to lastDay, and returns the ones it added.
async function addSlots(doctors, firstDay, lastDay) {
  const missing = await findMissingSlots(listSlots(doctors, firstDay, lastDay));
  if (missing.length > 0) {
    await models.Slot.insertMany(missing);
  }
  return missing;
}

// ---------- Hospitals, doctors and demo accounts ----------

// Copies a list and renames "id" to "_id", because data.js writes "id" but MongoDB wants "_id".
function changeIdName(list) {
  const result = [];
  for (const item of list) {
    const copy = { _id: item.id };
    for (const key in item) {   // copy every other field
      if (key !== "id") {
        copy[key] = item[key];
      }
    }
    result.push(copy);
  }
  return result;
}

// Makes the demo staff login, if there is no staff account yet.
async function addDemoStaff() {
  const staffCount = await models.Staff.countDocuments({});
  if (staffCount === 0) {
    await models.Staff.create({
      name: "Hospital Staff",
      email: "staff@smarthospital.demo",
      passwordHash: auth.hashPassword("demo1234")
    });
  }
}

// Makes the demo patient login, if it does not exist yet.
async function addDemoPatient() {
  const demoCount = await models.User.countDocuments({ phone: "01712345678" });
  if (demoCount === 0) {
    await models.User.create({
      name: "Demo Patient",
      phone: "01712345678",
      area: "Dhanmondi",
      passwordHash: auth.hashPassword("1234")
    });
  }
}

// ---------- Sample bookings (made up, so the staff page has numbers to show) ----------

// Picks one random item from a list.
function randomItem(list) {
  const index = Math.floor(Math.random() * list.length);
  return list[index];
}

// Makes a fake mobile number: "017" and 8 random digits.
function randomPhone() {
  let phone = "017";
  for (let i = 0; i < 8; i++) {
    phone = phone + Math.floor(Math.random() * 10);
  }
  return phone;
}

// Picks what happened to a past booking: 70% completed, 20% missed, 10% rejected.
function randomPastStatus() {
  const number = Math.random();
  if (number < 0.7) {
    return "completed";
  }
  if (number < 0.9) {
    return "missed";
  }
  return "rejected";
}

// Makes one fake appointment for a slot.
function makeSampleAppointment(slot, hospitalId, status) {
  return {
    slotId: slot._id,
    doctorId: slot.doctorId,
    hospitalId: hospitalId,
    date: slot.date,
    time: slot.time,
    patientName: randomItem(DATA.samplePatients),
    phone: randomPhone(),
    userId: "",          // empty, because no real patient booked it
    status: status
  };
}

// Books some random slots with fake patients and saves those bookings.
async function addSampleBookings(doctors, slots) {
  // So we can find the hospital of a doctor by the doctor's id.
  const hospitalOfDoctor = {};
  for (const doctor of doctors) {
    hospitalOfDoctor[doctor._id] = doctor.hospitalId;
  }

  const appointments = [];
  const bookedIds = [];

  for (const slot of slots) {
    const isPast = !time.isFuture(slot.date, slot.time);

    // Book about half of the old slots and one fourth of the coming slots.
    let chance = 0.25;
    if (isPast) {
      chance = 0.5;
    }
    if (Math.random() > chance) {
      continue;
    }

    let status = "booked";
    if (isPast) {
      status = randomPastStatus();
    }

    // A rejected booking does not keep its slot.
    if (status !== "rejected") {
      bookedIds.push(slot._id);
    }
    appointments.push(makeSampleAppointment(slot, hospitalOfDoctor[slot.doctorId], status));
  }

  if (appointments.length > 0) {
    await models.Appointment.insertMany(appointments);
  }
  if (bookedIds.length > 0) {
    await models.Slot.updateMany({ _id: { $in: bookedIds } }, { $set: { booked: true } });
  }
}

// ---------- The main jobs ----------

// Fills an empty database with everything the website needs.
async function seedDatabase() {
  await models.Hospital.insertMany(changeIdName(DATA.hospitals));
  const doctors = changeIdName(DATA.doctors);
  await models.Doctor.insertMany(doctors);

  await addDemoStaff();
  await addDemoPatient();

  // Slots for the last 6 days and the next 6 days.
  const slots = await addSlots(doctors, -6, 6);
  await addSampleBookings(doctors, slots);
}

let lastCheckedDay = "";   // the last date we checked the data

// Runs before API requests.
// First time: fill the database. Every new day: add the slots of the coming week.
async function ensureData() {
  if (lastCheckedDay === time.today()) {
    return;   // we already did it today
  }

  const doctorCount = await models.Doctor.countDocuments({});
  if (doctorCount === 0) {
    await seedDatabase();
  } else {
    const doctors = await models.Doctor.find({}).lean();
    await addSlots(doctors, 0, 6);
  }
  lastCheckedDay = time.today();
}

// For the "Reset demo data" button. Patient accounts are not deleted.
async function resetData() {
  await models.Appointment.deleteMany({});
  await models.Slot.deleteMany({});
  await models.Doctor.deleteMany({});
  await models.Hospital.deleteMany({});
  lastCheckedDay = "";
  await ensureData();
}

module.exports = {
  ensureData: ensureData,
  resetData: resetData
};
