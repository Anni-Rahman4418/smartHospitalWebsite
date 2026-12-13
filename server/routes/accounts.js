// ===================================================
// routes/accounts.js
// Create account, log in, log out and change area.
// ===================================================
const models = require("../models");
const DATA = require("../data");
const auth = require("../auth");

// The patient information we send to the browser (no password, no token).
function publicUser(user) {
  return { role: "patient", name: user.name, phone: user.phone, area: user.area };
}

// The number must be 11 digits and start with 01.
function isValidPhone(phone) {
  return /^01\d{9}$/.test(phone);
}

// Is this area in our list?
function isValidArea(areaName) {
  for (let i = 0; i < DATA.areas.length; i++) {
    if (DATA.areas[i].name === areaName) {
      return true;
    }
  }
  return false;
}

module.exports = function (app) {

  // ----- Create account -----
  app.post("/api/accounts/signup", async function (req, res, next) {
    try {
      const name = String(req.body.name || "").trim();
      const phone = String(req.body.phone || "").trim();
      const area = String(req.body.area || "");
      const password = String(req.body.password || "");

      // Check the form.
      if (name.length < 2) {
        return res.status(400).json({ error: "Please write your full name." });
      }
      if (!isValidPhone(phone)) {
        return res.status(400).json({ error: "Enter an 11-digit mobile number starting with 01." });
      }
      if (!isValidArea(area)) {
        return res.status(400).json({ error: "Please choose your area, so we can show the nearest doctors." });
      }
      if (password.length < 4) {
        return res.status(400).json({ error: "The password must be at least 4 characters." });
      }

      const oldUser = await models.User.findOne({ phone: phone }).lean();
      if (oldUser) {
        return res.status(409).json({ error: "An account with this number already exists. Please log in." });
      }

      // Save the new patient.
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
  });

  // ----- Patient log in -----
  app.post("/api/accounts/login", async function (req, res, next) {
    try {
      const phone = String(req.body.phone || "").trim();
      const password = String(req.body.password || "");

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
  });

  // ----- Staff log in -----
  app.post("/api/accounts/staff-login", async function (req, res, next) {
    try {
      const email = String(req.body.email || "").trim().toLowerCase();
      const password = String(req.body.password || "");

      const staff = await models.Staff.findOne({ email: email }).lean();
      if (!staff || !auth.checkPassword(password, staff.passwordHash)) {
        return res.status(401).json({ error: "Wrong email or password." });
      }

      const token = auth.newToken();
      await models.Staff.updateOne({ _id: staff._id }, { $set: { token: token } });
      res.json({ token: token, user: { role: "staff", name: staff.name } });
    } catch (error) {
      next(error);
    }
  });

  // ----- Who is logged in? -----
  app.get("/api/accounts/me", async function (req, res, next) {
    try {
      const token = auth.getToken(req);
      if (!token) {
        return res.json({ user: null });
      }

      const user = await models.User.findOne({ token: token }).lean();
      if (user) {
        return res.json({ user: publicUser(user) });
      }

      const staff = await models.Staff.findOne({ token: token }).lean();
      if (staff) {
        return res.json({ user: { role: "staff", name: staff.name } });
      }

      res.json({ user: null });
    } catch (error) {
      next(error);
    }
  });

  // ----- Log out -----
  app.post("/api/accounts/logout", async function (req, res, next) {
    try {
      const token = auth.getToken(req);
      if (token) {
        // Remove the token, so it does not work any more.
        await models.User.updateOne({ token: token }, { $set: { token: "" } });
        await models.Staff.updateOne({ token: token }, { $set: { token: "" } });
      }
      res.json({ ok: true });
    } catch (error) {
      next(error);
    }
  });

  // ----- Change "Your area" -----
  app.patch("/api/accounts/area", auth.requirePatient, async function (req, res, next) {
    try {
      const area = String(req.body.area || "");
      if (!isValidArea(area)) {
        return res.status(400).json({ error: "Unknown area." });
      }
      await models.User.updateOne({ _id: req.user._id }, { $set: { area: area } });
      res.json({ ok: true, area: area });
    } catch (error) {
      next(error);
    }
  });
};
