// ===================================================
// routes/accounts.js
// Create account, log in, log out and change area.
// ===================================================
const models = require("../models");
const DATA = require("../data");
const auth = require("../auth");

// ---------- Small helpers ----------

// Reads one value the browser sent, always as text ("" if it is missing).
function readText(value) {
  return String(value || "");
}

// The patient information we send to the browser (no password, no token).
function publicUser(user) {
  return { role: "patient", name: user.name, phone: user.phone, area: user.area };
}

// The staff information we send to the browser.
function publicStaff(staff) {
  return { role: "staff", name: staff.name };
}

// The number must be 11 digits and start with 01.
// The pattern means: "01", then exactly 9 more digits, and nothing else.
function isValidPhone(phone) {
  return /^01\d{9}$/.test(phone);
}

// Checks that the area is one of the areas in our list.
function isValidArea(areaName) {
  for (const area of DATA.areas) {
    if (area.name === areaName) {
      return true;
    }
  }
  return false;
}

// Checks the create account form. Gives the problem as text, or "" if all is fine.
function checkSignupForm(name, phone, area, password) {
  if (name.length < 2) {
    return "Please write your full name.";
  }
  if (!isValidPhone(phone)) {
    return "Enter an 11-digit mobile number starting with 01.";
  }
  if (!isValidArea(area)) {
    return "Please choose your area, so we can show the nearest doctors.";
  }
  if (password.length < 4) {
    return "The password must be at least 4 characters.";
  }
  return "";
}

// ---------- Routes ----------

// Creates a new patient account and logs the patient in.
async function signUp(req, res, next) {
  try {
    const name = readText(req.body.name).trim();
    const phone = readText(req.body.phone).trim();
    const area = readText(req.body.area);
    const password = readText(req.body.password);

    const problem = checkSignupForm(name, phone, area, password);
    if (problem !== "") {
      return res.status(400).json({ error: problem });
    }

    // One mobile number can have only one account.
    const oldUser = await models.User.findOne({ phone: phone }).lean();
    if (oldUser) {
      return res.status(409).json({ error: "An account with this number already exists. Please log in." });
    }

    // Save the new patient. Only the hash of the password is saved.
    const token = auth.newToken();
    const user = await models.User.create({
      name: name,
      phone: phone,
      area: area,
      passwordHash: auth.hashPassword(password),
      token: token
    });
    res.status(201).json({ token: token, user: publicUser(user) });
  } catch (error) {
    next(error);
  }
}

// Logs a patient in with mobile number and password.
async function logIn(req, res, next) {
  try {
    const phone = readText(req.body.phone).trim();
    const password = readText(req.body.password);

    if (!isValidPhone(phone)) {
      return res.status(400).json({ error: "Enter an 11-digit mobile number starting with 01." });
    }

    const user = await models.User.findOne({ phone: phone }).lean();
    if (!user) {
      return res.status(404).json({ error: "No account with this number. Please create an account first." });
    }
    if (!auth.checkPassword(password, user.passwordHash)) {
      return res.status(401).json({ error: "Wrong password. Please try again." });
    }

    // Give a new token every time.
    const token = auth.newToken();
    await models.User.updateOne({ _id: user._id }, { $set: { token: token } });
    res.json({ token: token, user: publicUser(user) });
  } catch (error) {
    next(error);
  }
}

// Logs a staff member in with email and password.
async function staffLogIn(req, res, next) {
  try {
    const email = readText(req.body.email).trim().toLowerCase();
    const password = readText(req.body.password);

    // One message for both mistakes, so nobody can find out which emails exist.
    const staff = await models.Staff.findOne({ email: email }).lean();
    if (!staff || !auth.checkPassword(password, staff.passwordHash)) {
      return res.status(401).json({ error: "Wrong email or password." });
    }

    const token = auth.newToken();
    await models.Staff.updateOne({ _id: staff._id }, { $set: { token: token } });
    res.json({ token: token, user: publicStaff(staff) });
  } catch (error) {
    next(error);
  }
}

// Tells the browser who is logged in, so you stay logged in after a refresh.
async function whoAmI(req, res, next) {
  try {
    const token = auth.getToken(req);

    const user = await auth.findByToken(models.User, token);
    if (user) {
      return res.json({ user: publicUser(user) });
    }

    const staff = await auth.findByToken(models.Staff, token);
    if (staff) {
      return res.json({ user: publicStaff(staff) });
    }

    res.json({ user: null });
  } catch (error) {
    next(error);
  }
}

// Logs out: removes the token, so it does not work any more.
async function logOut(req, res, next) {
  try {
    const token = auth.getToken(req);
    if (token) {
      await models.User.updateOne({ token: token }, { $set: { token: "" } });
      await models.Staff.updateOne({ token: token }, { $set: { token: "" } });
    }
    res.json({ ok: true });
  } catch (error) {
    next(error);
  }
}

// Saves a patient's new "Your area".
async function changeArea(req, res, next) {
  try {
    const area = readText(req.body.area);
    if (!isValidArea(area)) {
      return res.status(400).json({ error: "Unknown area." });
    }
    await models.User.updateOne({ _id: req.user._id }, { $set: { area: area } });
    res.json({ ok: true, area: area });
  } catch (error) {
    next(error);
  }
}

// Connects each address to its function. app.js calls this.
module.exports = function (app) {
  app.post("/api/accounts/signup", signUp);
  app.post("/api/accounts/login", logIn);
  app.post("/api/accounts/staff-login", staffLogIn);
  app.get("/api/accounts/me", whoAmI);
  app.post("/api/accounts/logout", logOut);
  app.patch("/api/accounts/area", auth.requirePatient, changeArea);
};
