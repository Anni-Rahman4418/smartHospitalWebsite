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

// Makes the text that we save instead of the password.
function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString("hex");
  const hash = crypto.scryptSync(password, salt, 64).toString("hex");
  return salt + ":" + hash;
}

// Checks if the typed password is correct.
function checkPassword(password, saved) {
  if (!saved || !saved.includes(":")) {
    return false;
  }

  const parts = saved.split(":");
  const salt = parts[0];
  const oldHash = parts[1];

  // Mix up the typed password in the same way and compare.
  const newHash = crypto.scryptSync(password, salt, 64).toString("hex");
  return crypto.timingSafeEqual(Buffer.from(oldHash, "hex"), Buffer.from(newHash, "hex"));
}

// Makes a new random token.
function newToken() {
  return crypto.randomBytes(24).toString("hex");
}

// Gets the token that the browser sent. It looks like "Bearer abc123".
function getToken(req) {
  const header = req.headers.authorization || "";
  if (header.startsWith("Bearer ")) {
    return header.slice(7);   // remove the word "Bearer "
  }
  return "";
}

// Only a logged in patient can go on.
async function requirePatient(req, res, next) {
  try {
    const token = getToken(req);
    let user = null;
    if (token) {
      user = await models.User.findOne({ token: token }).lean();
    }
    if (!user) {
      return res.status(401).json({ error: "Please log in again." });
    }
    req.user = user;
    next();
  } catch (error) {
    next(error);
  }
}

// Only logged in staff can go on.
async function requireStaff(req, res, next) {
  try {
    const token = getToken(req);
    let staff = null;
    if (token) {
      staff = await models.Staff.findOne({ token: token }).lean();
    }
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
  requirePatient: requirePatient,
  requireStaff: requireStaff
};
