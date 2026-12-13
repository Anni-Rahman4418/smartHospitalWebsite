# Smart Hospital

A full-stack website for finding the right doctor and booking a slot across hospitals in Dhaka.

**Patients** tell their symptoms (English or Bangla), see the suggested specialist, see the **nearest doctors** of that specialty and book a free time slot. They can see and cancel their appointments and find hospitals on a map.
**Hospital staff** see a dashboard for their hospital (fill rate, bookings, no-shows, bookings by specialty) and mark appointments completed, missed or rejected.

> **Internship project.** Doctor and hospital listings come from the hospitals' public websites (checked December 2026): Aalok Healthcare, The Ibn Sina Trust, Lubana General Hospital, Labaid, Bangladesh Specialized Hospital, Bangladesh Medical University and Central Hospital. Chamber times are real only for the Aalok doctors; all other times, every booking and every sample patient are simulated. **Bookings do not reach any hospital.** Do not enter real patient information.

## Tech stack

| Part | Technology |
|---|---|
| Frontend | HTML, CSS (with animations), JavaScript |
| Backend | Node.js, Express |
| Database | MongoDB (with Mongoose) |
| Hosting | Vercel (website + API) and MongoDB Atlas (database) |

## Project structure

```
public/                 The website (frontend)
  index.html            All pages (one is shown at a time)
  css/style.css         The design
  css/animations.css    All animations
  js/api.js             Talks to the server (fetch)
  js/helpers.js         Dates, distance, messages, count-up animation
  js/login.js           Who are you?, create account, log in, log out
  js/symptoms.js        Symptom checker page
  js/doctors.js         Doctor list and booking popup
  js/appointments.js    My appointments, cancel
  js/map.js             Your area, map of Dhaka, hospital list
  js/staff.js           Staff dashboard
  js/main.js            Page switching and start-up
server/                 The backend
  server.js             Starts the server on your computer
  app.js                Express app: website files + API
  db.js                 Connects to MongoDB
  models.js             Hospital, Doctor, Slot, Appointment, User, Staff
  data.js               Hospitals, doctors, symptom keywords, areas
  seed.js               Fills an empty database, keeps slots up to date
  auth.js               Password hashing, login tokens
  time.js               Bangladesh time
  routes/accounts.js    /api/accounts/...  sign up, log in, log out, area
  routes/doctors.js     /api/meta, /api/doctors, /api/symptoms
  routes/appointments.js /api/appointments/...  book, mine, cancel
  routes/staff.js       /api/staff/...  dashboard, status, reset
api/index.js            Runs the same app on Vercel
vercel.json             Vercel settings
```

## Run it on your computer

You need **Node.js 20.12 or newer** and **MongoDB**: either installed on your computer (MongoDB Community Server) or a free **MongoDB Atlas** cluster.

```bash
npm install
cp .env.example .env        # then put your MongoDB connection string in .env
npm start
```

Open **http://localhost:3000**. The first start fills the database with the hospitals, doctors, demo accounts, time slots and sample bookings (takes a few seconds).

Check the server: http://localhost:3000/api/health should show `{"ok":true}`.

## Demo logins

| Who | Login |
|---|---|
| Patient | Click **Create account**, or use `01712345678` / `1234` |
| Staff | `staff@smarthospital.demo` / `demo1234` (or click "fill in") |

## Put it online (Vercel + MongoDB Atlas)

1. **MongoDB Atlas** (https://www.mongodb.com/cloud/atlas): create a free cluster, a database user (password with letters and numbers only), and in **Network Access** allow `0.0.0.0/0`. Copy the connection string and add the database name: `mongodb+srv://USER:PASSWORD@cluster0.xxxxx.mongodb.net/smarthospital?retryWrites=true&w=majority`
2. Put this folder on **GitHub**.
3. On **Vercel** (https://vercel.com): Add New › Project › import the repository. Add the environment variable **`MONGODB_URI`** with your connection string, then **Deploy**.
4. Open `https://YOUR-PROJECT.vercel.app/api/health`, then the site.

Because the site shows real doctors' names with simulated free slots, keep the link for your defense only (do not advertise it), and take it down afterwards.

## API

| Method and path | What it does | Who |
|---|---|---|
| `GET /api/health` | Server is running | anyone |
| `GET /api/meta` | Hospitals, specialties, areas | anyone |
| `GET /api/doctors` | Doctors with free-slot count and next free slot | anyone |
| `GET /api/doctors/:id/slots` | A doctor's slots for the next 7 days | anyone |
| `POST /api/symptoms` | Suggest specialties for symptom text | anyone |
| `POST /api/accounts/signup` | Create a patient account | anyone |
| `POST /api/accounts/login` | Patient log in | anyone |
| `POST /api/accounts/staff-login` | Staff log in | anyone |
| `GET /api/accounts/me` | Who is logged in | logged in |
| `POST /api/accounts/logout` | Log out (token stops working) | logged in |
| `PATCH /api/accounts/area` | Change "Your area" | patient |
| `POST /api/appointments` | Book a slot (409 if just taken) | patient |
| `GET /api/appointments/mine` | My appointments | patient |
| `PATCH /api/appointments/:id/cancel` | Cancel my appointment | patient |
| `GET /api/staff/dashboard?hospital=` | Dashboard numbers and appointments | staff |
| `PATCH /api/staff/appointments/:id` | Set completed / missed / rejected | staff |
| `POST /api/staff/reset` | Recreate the demo bookings | staff |

## Troubleshooting

| You see | Fix |
|---|---|
| "MONGODB_URI is missing" | Create `.env` from `.env.example` (local) or add the variable in Vercel and redeploy. |
| "Cannot reach the database" | Is MongoDB running? On Atlas: check the password and Network Access (0.0.0.0/0). |
| `npm start` says `loadEnvFile is not a function` | Update Node.js to 20.12 or newer. |
| Blank page or nothing loads | Open the browser console (F12) and the terminal where the server runs, and read the error. |

See **HOW-IT-WORKS.md** for a simple explanation of the code and viva questions.
