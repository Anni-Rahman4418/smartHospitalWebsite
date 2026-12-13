// ===================================================
// seed.js
// Puts the first data into the database: hospitals, doctors,
// demo accounts, time slots and some example bookings.
// ===================================================
const models = require("./models");
const DATA = require("./data");
const time = require("./time");
const auth = require("./auth");

// Makes the time slots of all doctors, from firstDay to lastDay (0 means today).
// It returns only the new slots that it added.
async function makeSlots(doctors, firstDay, lastDay) {
  const today = time.today();
  const newSlots = [];
  const ids = [];

  for (let day = firstDay; day <= lastDay; day++) {
    const date = time.addDays(today, day);

    for (let i = 0; i < doctors.length; i++) {
      const doctor = doctors[i];

      // Skip if the doctor does not come on this day.
      if (!doctor.days.includes(time.weekday(date))) {
        continue;
      }

      for (let k = 0; k < doctor.count; k++) {
        const minutes = time.timeToMinutes(doctor.start) + k * doctor.step;
        const slotTime = time.minutesToTime(minutes);
        const id = doctor._id + "|" + date + "|" + slotTime;

        newSlots.push({ _id: id, doctorId: doctor._id, date: date, time: slotTime, booked: false });
        ids.push(id);
      }
    }
  }

  // Find which slots are already saved, so we do not add them twice.
  const oldSlots = await models.Slot.find({ _id: { $in: ids } }).lean();
  const oldIds = [];
  for (let i = 0; i < oldSlots.length; i++) {
    oldIds.push(oldSlots[i]._id);
  }

  const missing = [];
  for (let i = 0; i < newSlots.length; i++) {
    if (!oldIds.includes(newSlots[i]._id)) {
      missing.push(newSlots[i]);
    }
  }

  if (missing.length > 0) {
    await models.Slot.insertMany(missing);
  }
  return missing;
}

// Gives one random item from a list.
function randomItem(list) {
  const index = Math.floor(Math.random() * list.length);
  return list[index];
}

// Makes a fake mobile number.
function randomPhone() {
  let phone = "017";
  for (let i = 0; i < 8; i++) {
    phone = phone + Math.floor(Math.random() * 10);
  }
  return phone;
}

// In data.js we write "id", but MongoDB wants "_id".
function changeIdName(list) {
  const result = [];
  for (let i = 0; i < list.length; i++) {
    const item = Object.assign({ _id: list[i].id }, list[i]);   // copy
    delete item.id;
    result.push(item);
  }
  return result;
}

// Fills the empty database.
async function seedDatabase() {
  // 1. Hospitals and doctors
  await models.Hospital.insertMany(changeIdName(DATA.hospitals));
  const doctors = changeIdName(DATA.doctors);
  await models.Doctor.insertMany(doctors);

  // 2. Demo accounts
  const staffCount = await models.Staff.countDocuments({});
  if (staffCount === 0) {
    await models.Staff.create({
      name: "Hospital Staff",
      email: "staff@smarthospital.demo",
      passwordHash: auth.hashPassword("demo1234")
    });
  }

  const demoCount = await models.User.countDocuments({ phone: "01712345678" });
  if (demoCount === 0) {
    await models.User.create({
      name: "Demo Patient",
      phone: "01712345678",
      area: "Dhanmondi",
      passwordHash: auth.hashPassword("1234")
    });
  }

  // 3. Slots for the last 6 days and the next 6 days
  const slots = await makeSlots(doctors, -6, 6);

  // 4. Some fake bookings, so the staff page has numbers to show
  const hospitalOfDoctor = {};
  for (let i = 0; i < doctors.length; i++) {
    hospitalOfDoctor[doctors[i]._id] = doctors[i].hospitalId;
  }

  const appointments = [];
  const bookedIds = [];

  for (let i = 0; i < slots.length; i++) {
    const slot = slots[i];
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
      const number = Math.random();
      if (number < 0.7) {
        status = "completed";
      } else if (number < 0.9) {
        status = "missed";
      } else {
        status = "rejected";
      }
    }

    if (status !== "rejected") {
      bookedIds.push(slot._id);
    }

    appointments.push({
      slotId: slot._id,
      doctorId: slot.doctorId,
      hospitalId: hospitalOfDoctor[slot.doctorId],
      date: slot.date,
      time: slot.time,
      patientName: randomItem(DATA.samplePatients),
      phone: randomPhone(),
      userId: "",
      status: status
    });
  }

  if (appointments.length > 0) {
    await models.Appointment.insertMany(appointments);
  }
  if (bookedIds.length > 0) {
    await models.Slot.updateMany({ _id: { $in: bookedIds } }, { $set: { booked: true } });
  }
}

let lastCheckedDay = "";

// First time: fill the database.
// Every new day: add the slots of the coming week.
async function ensureData() {
  if (lastCheckedDay === time.today()) {
    return;   // we already did it today
  }

  const doctorCount = await models.Doctor.countDocuments({});
  if (doctorCount === 0) {
    await seedDatabase();
  } else {
    const doctors = await models.Doctor.find({}).lean();
    await makeSlots(doctors, 0, 6);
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
