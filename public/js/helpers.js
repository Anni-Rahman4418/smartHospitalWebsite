// ===================================================
// helpers.js
// Small functions that many pages use.
// ===================================================

// Data loaded from the server when the page opens (see main.js).
var meta = { hospitals: [], specialties: [], areas: [] };   // hospitals, specialties, areas
var doctors = [];                                           // all doctors with their free slots


// ---------- Dates and times (Bangladesh time) ----------

// Bangladesh is 6 hours ahead of UTC, so we add 6 hours and read it with getUTC...().
function getBangladeshNow() {
  return new Date(Date.now() + 6 * 60 * 60 * 1000);
}

function dateToText(date) {
  var month = date.getUTCMonth() + 1;
  var day = date.getUTCDate();
  if (month < 10) { month = "0" + month; }
  if (day < 10) { day = "0" + day; }
  return date.getUTCFullYear() + "-" + month + "-" + day;
}

function getToday() {
  return dateToText(getBangladeshNow());
}

function addDays(dateText, numberOfDays) {
  var date = new Date(dateText + "T00:00:00Z");
  date.setUTCDate(date.getUTCDate() + numberOfDays);
  return dateToText(date);
}

// "17:40" becomes "5:40 PM".
function showTime(time) {
  var parts = time.split(":");
  var hours = Number(parts[0]);
  var amPm = "AM";
  if (hours >= 12) { amPm = "PM"; }
  hours = hours % 12;
  if (hours == 0) { hours = 12; }
  return hours + ":" + parts[1] + " " + amPm;
}

var DAY_NAMES = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
var MONTH_NAMES = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

// "2026-12-15" becomes "Today", "Tomorrow" or "Tue, 15 Dec".
function showDate(dateText) {
  var today = getToday();
  if (dateText == today) { return "Today"; }
  if (dateText == addDays(today, 1)) { return "Tomorrow"; }
  var date = new Date(dateText + "T00:00:00Z");
  return DAY_NAMES[date.getUTCDay()] + ", " + date.getUTCDate() + " " + MONTH_NAMES[date.getUTCMonth()];
}


// ---------- Distance ----------

// Straight-line distance between two places on the map, in km.
// This maths is called the "haversine formula". It is used because the earth is round.
function distanceInKm(lat1, lng1, lat2, lng2) {
  var earthRadius = 6371;
  var toRadians = Math.PI / 180;
  var latDifference = (lat2 - lat1) * toRadians;
  var lngDifference = (lng2 - lng1) * toRadians;
  var a = Math.sin(latDifference / 2) * Math.sin(latDifference / 2) +
          Math.cos(lat1 * toRadians) * Math.cos(lat2 * toRadians) *
          Math.sin(lngDifference / 2) * Math.sin(lngDifference / 2);
  return 2 * earthRadius * Math.asin(Math.sqrt(a));
}

function showDistance(km) {
  if (km < 1) { return Math.round(km * 1000) + " m"; }
  return km.toFixed(1) + " km";
}


// ---------- Finding things ----------

function findHospital(hospitalId) {
  for (var i = 0; i < meta.hospitals.length; i++) {
    if (meta.hospitals[i].id == hospitalId) { return meta.hospitals[i]; }
  }
  return null;
}

function findDoctor(doctorId) {
  for (var i = 0; i < doctors.length; i++) {
    if (doctors[i].id == doctorId) { return doctors[i]; }
  }
  return null;
}

// How many doctors a hospital has on the site.
function countDoctors(hospitalId) {
  var count = 0;
  for (var i = 0; i < doctors.length; i++) {
    if (doctors[i].hospitalId == hospitalId) { count++; }
  }
  return count;
}


// ---------- Text helpers ----------

// Changes special signs, so a name like "<b>" cannot break our page.
function safeText(text) {
  return String(text)
    .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}

// "Prof. Dr. A K M Musa" becomes "AM".
function getInitials(name) {
  var words = name.replace(/\(.*?\)/g, "").split(" ");
  var titles = ["dr.", "dr", "prof.", "prof", "professor", "brig.", "gen.", "lt.", "col.", "major", "general", "asst.", "assoc.", "md.", "md", "ret.", "retd."];
  var real = [];
  for (var i = 0; i < words.length; i++) {
    var w = words[i].trim();
    if (w != "" && titles.indexOf(w.toLowerCase()) == -1) { real.push(w); }
  }
  if (real.length == 0) { return "Dr"; }
  var first = real[0].charAt(0);
  var last = "";
  if (real.length > 1) { last = real[real.length - 1].charAt(0); }
  return (first + last).toUpperCase();
}

function capitalize(word) {
  return word.charAt(0).toUpperCase() + word.slice(1);
}


// ---------- Animations ----------

// Does the person prefer less movement? (a setting in their phone or computer)
function wantsLessMotion() {
  return window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

// Counts a number up from 0, e.g. 0 → 43, in about 0.8 seconds.
function countUp(element, target, suffix) {
  suffix = suffix || "";
  if (wantsLessMotion()) { element.textContent = target + suffix; return; }

  var startTime = null;
  function step(now) {
    if (startTime == null) { startTime = now; }
    var progress = Math.min((now - startTime) / 800, 1);
    var eased = 1 - Math.pow(1 - progress, 3);           // so it is fast first and slow at the end
    element.textContent = Math.round(target * eased) + suffix;
    if (progress < 1) { requestAnimationFrame(step); }
  }
  requestAnimationFrame(step);
}

// Shows or hides the loading spinner.
function showLoading(isLoading) {
  var loading = document.getElementById("loading");
  if (isLoading) { loading.className = "show"; }
  else { loading.className = ""; }
}


// ---------- Small message at the bottom of the screen ----------

var messageTimer = null;

function showMessage(text, isError) {
  var box = document.getElementById("message");
  box.textContent = text;
  if (isError) { box.className = "show error-message"; }
  else { box.className = "show"; }
  clearTimeout(messageTimer);
  messageTimer = setTimeout(function () { box.className = ""; }, 3200);
}


// ---------- "Are you sure?" popup ----------
// Our own popup, because some browsers block the built-in confirm().

var actionAfterYes = null;

function askConfirm(title, text, yesButtonText, actionToRun) {
  document.getElementById("confirm-title").textContent = title;
  document.getElementById("confirm-text").textContent = text;
  document.getElementById("confirm-yes-button").textContent = yesButtonText;
  actionAfterYes = actionToRun;
  document.getElementById("confirm-popup").style.display = "flex";
}

function confirmYes() {
  document.getElementById("confirm-popup").style.display = "none";
  var action = actionAfterYes;
  actionAfterYes = null;
  if (action != null) { action(); }
}

function confirmNo() {
  document.getElementById("confirm-popup").style.display = "none";
  actionAfterYes = null;
}
