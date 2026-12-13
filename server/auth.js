// ===================================================
// auth.js
// Passwords and login.
//
// - We never save the real password. We save a mixed up version of it
//   (called a "hash"). We also add some random letters (called "salt").
// - After login, the browser gets a random "token". The browser sends it
//   with every request, so the server knows who is asking.
// ===================================================
const crypto = require("crypto");
const models = require("./models");

// Mixes up a password together with a salt, using scrypt.
// The same password and salt always give the same result.
function scryptText(password, salt) {
  return crypto.scryptSync(password, salt, 64).toString("hex");
}

// Makes the text that we save instead of the password: "salt:hash".
// The salt is random, so two people with the same password get different hashes.
function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString("hex");
  const hash = scryptText(password, salt);
  return salt + ":" + hash;
}

// Checks if the typed password is correct, without knowing the real password.
function checkPassword(password, saved) {
  if (!saved || !saved.includes(":")) {
    return false;
  }

  const parts = saved.split(":");
  const salt = parts[0];
  const oldHash = parts[1];

  // Mix up the typed password in the same way and compare.
  // timingSafeEqual always takes the same time, so an attacker learns nothing from the speed.
  const newHash = scryptText(password, salt);
  return crypto.timingSafeEqual(Buffer.from(oldHash, "hex"), Buffer.from(newHash, "hex"));
}

// Makes a new random token for someone who just logged in.
function newToken() {
  return crypto.randomBytes(24).toString("hex");
}

// Gets the token that the browser sent. It looks like "Bearer abc123".
function getToken(req) {
  const header = req.headers.authorization || "";
  if (header.startsWith("Bearer ")) {
    return header.slice(7);   // remove the word "Bearer " (7 letters)
  }
  return "";
}

// Finds the patient or staff member who has this token (null if nobody).
// "model" is models.User or models.Staff.
// lean() gives back a plain object, which is faster when we only read it.
async function findByToken(model, token) {
  if (!token) {
    return null;
  }
  return await model.findOne({ token: token }).lean();
}

// Runs before patient routes: only a logged in patient can go on.
async function requirePatient(req, res, next) {
  try {
    const user = await findByToken(models.User, getToken(req));
    if (!user) {
      return res.status(401).json({ error: "Please log in again." });
    }
    req.user = user;   // the route can now use req.user
    next();
  } catch (error) {
    next(error);
  }
}

// Runs before staff routes: only logged in staff can go on.
async function requireStaff(req, res, next) {
  try {
    const staff = await findByToken(models.Staff, getToken(req));
    if (!staff) {
      return res.status(401).json({ error: "Staff login needed." });
    }
    req.staff = staff;
    next();
  } catch (error) {
    next(error);
  }
}

module.exports = {
  hashPassword: hashPassword,
  checkPassword: checkPassword,
  newToken: newToken,
  getToken: getToken,
  findByToken: findByToken,
  requirePatient: requirePatient,
  requireStaff: requireStaff
};
