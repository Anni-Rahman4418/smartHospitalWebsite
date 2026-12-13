# How Smart Hospital works (simple explanation)

## 1. The three parts

```
 Browser (frontend)            Server (backend)                 Database
 HTML, CSS, JavaScript  ──▶   Node.js + Express   ──▶   MongoDB (Mongoose)
 public/                       server/                          collections:
 shows pages,                  checks every request,            hospitals, doctors, slots,
 sends requests with fetch()   applies the rules, answers JSON   appointments, users, staff
```

- The **frontend** never touches the database. It asks the server, e.g. `fetch("/api/doctors")`.
- The **backend** decides everything that must be correct for everyone: who is logged in, whether a slot is still free, which appointments a patient may see.
- **MongoDB** keeps the data, so every user on every device sees the same bookings.

## 2. What happens when the site opens

`public/js/main.js` → `startApp()`:
1. `GET /api/meta` – hospitals, specialties and areas.
2. `GET /api/doctors` – all doctors with their number of free slots.
3. `GET /api/accounts/me` – if the browser has a login token, who it belongs to.
4. `showPage(homePage())` shows the right first page: **Who are you?**, the symptoms page (patient) or the dashboard (staff).

`showPage()` does its work in small steps: `canOpen()` (is this person allowed?), `switchPageSection()` (show one page, hide the others), `drawMenu()`, then `drawPageContent()`.

On the server, `prepareDatabase()` (`server/app.js`) runs before API requests (except the health check): it connects to MongoDB (`connectDB()`) and calls `ensureData()` (`server/seed.js`). For an empty database, `seedDatabase()` adds the hospitals and doctors from `server/data.js`, two demo accounts (`addDemoStaff`, `addDemoPatient`), slots for the last and next 6 days (`addSlots`) and sample bookings (`addSampleBookings`). Every new day it adds slots for the coming week.

## 3. The data (MongoDB collections)

| Collection | Main fields |
|---|---|
| hospitals | `_id` ("h1"), name, area, address, phone, website, lat, lng |
| doctors | `_id` ("d1"), name, specialty, degree, hospitalId, days, start, count, step, timeSource |
| slots | `_id` ("d1\|2026-12-14\|17:30"), doctorId, date, time, booked |
| appointments | slotId, doctorId, hospitalId, date, time, patientName, phone, userId, status |
| users | name, phone (unique), area, passwordHash, token |
| staff accounts (Staff model) | name, email (unique), passwordHash, token |

**Where the doctor data comes from:** names, specialties, hospitals, addresses and phone numbers are from each hospital's public website (December 2026). Degrees only where listed (Central Hospital). Chamber times are real for Aalok doctors (`timeSource: "hospital"`), simulated for the others; the booking popup says which. Patients and bookings are made up.

## 4. Accounts and login (`server/auth.js`, `server/routes/accounts.js`)

- **Create account:** the server checks the name, the mobile number (11 digits, starts with 01), the area and the password (at least 4 characters), and that no account already has this number.
- **Passwords are never saved.** The server saves a **hash** made with `scrypt` (built into Node.js) and a random **salt**: `salt:hash`. To check a password, it hashes the typed password with the same salt and compares.
- **Token:** after login the server creates a random token, saves it in the user's document and sends it to the browser. The browser keeps it in localStorage and sends it with every request: `Authorization: Bearer <token>`. `requirePatient` and `requireStaff` check it before patient or staff routes run; both use `findByToken()`.
- **Log out:** the server deletes the token, so it stops working.

## 5. Symptom checker (`server/routes/doctors.js`)

`POST /api/symptoms` with the text. The server (`postSymptoms` → `checkSymptoms`):
1. adds a space at both ends and makes it lower case,
2. looks for **emergency words** with `isEmergency()` (e.g. "chest pain", "শ্বাসকষ্ট") → emergency warning with 999,
3. checks each rule in `data.js` with `findMatchedWord()`: a specialty with keywords in English and Bangla. Short words are written with spaces (`" ear "`) so "ear" does not match "heart".
4. answers `{ emergency, specialties }`. The browser then shows the doctors of those specialties, **nearest first**. It never names a disease.

## 6. Nearest doctors (`public/js/helpers.js`, `map.js`, `doctors.js`)

Each patient chooses an **area** at sign-up (saved in MongoDB). Each area has a latitude and longitude. The browser measures the straight-line distance from there to each doctor's hospital (`distanceInKm()`, the haversine formula) and sorts the list with `compareByDistance()`. "Your area" can be changed at any time (`PATCH /api/accounts/area`).

## 7. Booking and how double booking is stopped (`server/routes/appointments.js`)

`bookAppointment()` checks the patient name, that the slot exists and that its time has not passed. Then:

```js
// takeSlot(slotId)
return await models.Slot.findOneAndUpdate(
  { _id: slotId, booked: false },     // only a slot that is still free
  { $set: { booked: true } },         // mark it booked in the same step
  { new: true }
).lean();
```

```js
// in bookAppointment()
const taken = await takeSlot(slotId);
if (!taken) {
  return res.status(409).json({ error: "Sorry, someone just booked this slot. Please pick another time." });
}
```

Only after that, `saveAppointment()` stores the appointment.

MongoDB changes a single document **atomically**: if two patients press Book at the same moment, only one update finds `booked: false`. The other gets **409 Conflict**, and the browser shows a message and reloads the slots. The slot's `_id` (doctor|date|time) also makes duplicate slots impossible.

Cancelling (patient, `freeSlot()`) or rejecting (staff, `setStatus()`) sets the slot back to `booked: false`.

In the browser the steps are: `openBooking()` → `loadSlots()` → `drawBooking()` → `chooseSlot()` → `confirmBooking()` → `showSuccess()`.

## 8. Staff dashboard (`server/routes/staff.js`)

`getDashboard()` counts the hospital's appointments by status and today's bookings (`countByStatus`), bookings by specialty (`countBySpecialty`), and the **fill rate** = booked future slots ÷ all future slots of the next 7 days × 100 (`getFillRate`). The browser draws them with `drawNumberBoxes()`, `drawSpecialtyBars()` and `drawStaffTable()`. Status changes use `findOneAndUpdate({ _id, status: "booked" }, …)` so the same appointment cannot be changed twice.

## 9. Bangladesh time (`server/time.js`)

Servers often run in UTC. We always add **6 hours** to UTC and read the result with `getUTC…()`, so "today" is the Bangladesh date even at 2 AM. The server does this in `bangladeshNow()`, the browser in `getBangladeshNow()`. Dates are stored as text like `"2026-12-14"`.

## 10. Animations (`public/css/animations.css`)

Pages fade in; cards appear one after another (`animation-delay` from `--i`); cards lift on hover; the emergency button pulses; the first page has a drawing heartbeat line and floating cards; popups "pop" open; the booking tick draws itself; numbers count up (`countUp()` in helpers.js) and bars grow. All movement is switched off for people whose device asks for **reduced motion**.

---

## Viva questions and simple answers

**Which languages and technologies did you use?**
HTML, CSS and JavaScript for the frontend; Node.js with Express for the backend; MongoDB with Mongoose for the database; hosted on Vercel with MongoDB Atlas.

**What is the difference between your frontend and backend?**
The frontend shows the pages and sends requests. The backend receives them, checks who is asking and whether it is allowed, reads or writes MongoDB, and sends back JSON.

**What is an API? Give an example.**
A list of addresses the frontend can call. Example: `POST /api/appointments` with `{ slotId, patientName }` books a slot and answers with the appointment, or 409 if the slot was just taken.

**How do you store passwords?**
We never store them. We store a scrypt hash with a random salt. To log in, the typed password is hashed the same way and compared.

**How does the server know who is logged in?**
At login it gives the browser a random token and saves it in the user's record. The browser sends it in the `Authorization` header with every request.

**How do you stop two people booking the same slot?**
One atomic `findOneAndUpdate` that only matches the slot if `booked` is `false`. Only one request can succeed; the other gets 409.

**Why MongoDB?**
The data is a few simple collections (hospitals, doctors, slots, appointments, users), MongoDB stores them as JSON-like documents that match our JavaScript objects, and Atlas has a free cloud tier.

**Where does the doctor data come from? Is it real?**
Names, specialties, hospitals and addresses are from the hospitals' public websites. The free slots and bookings are simulated, and the site says so. Chamber times are real only for Aalok doctors.

**How does the symptom checker work?**
Keyword rules in English and Bangla map to specialties; emergency words show a 999 warning. It never diagnoses.

**What would you add for real use?**
OTP login by SMS, real schedules from each hospital, SMS reminders, staff accounts per hospital, payments, and doctor-reviewed symptom rules.
