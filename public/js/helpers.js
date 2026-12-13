// ===================================================
// helpers.js
// Small functions that many pages use.
// ===================================================

// Data loaded from the server when the page opens (see main.js).
var meta = { hospitals: [], specialties: [], areas: [] };   // hospitals, specialties, areas
var doctors = [];                                           // all doctors with their free slots


// ---------- Dates and times (Bangladesh time) ----------

// Gives the time in Bangladesh right now. Bangladesh is 6 hours ahead of UTC,
// so we add 6 hours and read it with getUTC...().
function getBangladeshNow() {
  var sixHours = 6 * 60 * 60 * 1000;   // in milliseconds
  return new Date(Date.now() + sixHours);
}

// Turns 5 into "05", so dates always have two digits.
function twoDigits(number) {
  if (number < 10) {
    return "0" + number;
  }
  return String(number);
}

// Makes a date text like "2026-12-14", the same way the server saves dates.
function dateToText(date) {
  var month = twoDigits(date.getUTCMonth() + 1);   // months start from 0
  var day = twoDigits(date.getUTCDate());
  return date.getUTCFullYear() + "-" + month + "-" + day;
}

// Turns a date text back into a Date, so we can do maths with it.
function textToDate(dateText) {
  return new Date(dateText + "T00:00:00Z");
}

// Gives today's date in Bangladesh.
function getToday() {
  return dateToText(getBangladeshNow());
}

// Counts forward from a date, for example to find "tomorrow".
function addDays(dateText, numberOfDays) {
  var date = textToDate(dateText);
  date.setUTCDate(date.getUTCDate() + numberOfDays);
  return dateToText(date);
}

// Shows a time in an easy way: "17:40" becomes "5:40 PM".
function showTime(time) {
  var parts = time.split(":");
  var hours = Number(parts[0]);
  var amPm = "AM";
  if (hours >= 12) {
    amPm = "PM";
  }
  hours = hours % 12;
  if (hours == 0) {
    hours = 12;   // 0 o'clock and 12 o'clock are both shown as 12
  }
  return hours + ":" + parts[1] + " " + amPm;
}

var DAY_NAMES = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
var MONTH_NAMES = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

// Shows a date in an easy way: "Today", "Tomorrow" or "Tue, 15 Dec".
function showDate(dateText) {
  var today = getToday();
  if (dateText == today) {
    return "Today";
  }
  if (dateText == addDays(today, 1)) {
    return "Tomorrow";
  }
  var date = textToDate(dateText);
  return DAY_NAMES[date.getUTCDay()] + ", " + date.getUTCDate() + " " + MONTH_NAMES[date.getUTCMonth()];
}


// ---------- Distance ----------

// Straight-line distance between two places on the map, in km.
// This maths is called the "haversine formula". It is used because the earth is round.
function distanceInKm(lat1, lng1, lat2, lng2) {
  var earthRadius = 6371;            // in km
  var toRadians = Math.PI / 180;     // Math.sin and Math.cos need radians, not degrees
  var latDifference = (lat2 - lat1) * toRadians;
  var lngDifference = (lng2 - lng1) * toRadians;
  var a = Math.sin(latDifference / 2) * Math.sin(latDifference / 2) +
          Math.cos(lat1 * toRadians) * Math.cos(lat2 * toRadians) *
          Math.sin(lngDifference / 2) * Math.sin(lngDifference / 2);
  return 2 * earthRadius * Math.asin(Math.sqrt(a));
}

// Shows a distance in meters if it is short, otherwise in km.
function showDistance(km) {
  if (km < 1) {
    return Math.round(km * 1000) + " m";
  }
  return km.toFixed(1) + " km";   // one number after the point
}


// ---------- Finding things ----------

// Finds a hospital by its id.
function findHospital(hospitalId) {
  for (var i = 0; i < meta.hospitals.length; i++) {
    if (meta.hospitals[i].id == hospitalId) {
      return meta.hospitals[i];
    }
  }
  return null;
}

// Finds a doctor by their id.
function findDoctor(doctorId) {
  for (var i = 0; i < doctors.length; i++) {
    if (doctors[i].id == doctorId) {
      return doctors[i];
    }
  }
  return null;
}

// Counts how many doctors a hospital has on the site.
function countDoctors(hospitalId) {
  var count = 0;
  for (var i = 0; i < doctors.length; i++) {
    if (doctors[i].hospitalId == hospitalId) {
      count++;
    }
  }
  return count;
}

// Counts the hospitals that have at least one doctor on the site.
function countHospitalsWithDoctors() {
  var count = 0;
  for (var i = 0; i < meta.hospitals.length; i++) {
    if (countDoctors(meta.hospitals[i].id) > 0) {
      count++;
    }
  }
  return count;
}


// ---------- Text helpers ----------

// Changes special signs, so a name like "<b>" cannot break our page.
// "&" must be changed first, because the other codes also use "&".
// The /g means "change every one, not only the first".
function safeText(text) {
  var result = String(text);
  result = result.replace(/&/g, "&amp;");
  result = result.replace(/</g, "&lt;");
  result = result.replace(/>/g, "&gt;");
  result = result.replace(/"/g, "&quot;");
  result = result.replace(/'/g, "&#39;");
  return result;
}

// Words that are titles, not real names.
var NAME_TITLES = ["dr.", "dr", "prof.", "prof", "professor", "brig.", "gen.", "lt.", "col.", "major", "general", "asst.", "assoc.", "md.", "md", "ret.", "retd."];

// Splits a name into words, without titles and without text in (brackets).
function getRealNames(name) {
  var nameWithoutBrackets = name.replace(/\(.*?\)/g, "");   // the pattern finds "( anything )"
  var words = nameWithoutBrackets.split(" ");
  var real = [];
  for (var i = 0; i < words.length; i++) {
    var word = words[i].trim();
    if (word != "" && !NAME_TITLES.includes(word.toLowerCase())) {
      real.push(word);
    }
  }
  return real;
}

// Makes the two letters for the round picture: "Prof. Dr. A K M Musa" becomes "AM".
function getInitials(name) {
  var names = getRealNames(name);
  if (names.length == 0) {
    return "Dr";
  }
  var first = names[0].charAt(0);
  var last = "";
  if (names.length > 1) {
    last = names[names.length - 1].charAt(0);
  }
  return (first + last).toUpperCase();
}

// Makes the first letter big: "booked" becomes "Booked".
function capitalize(word) {
  return word.charAt(0).toUpperCase() + word.slice(1);
}


// ---------- Showing and hiding ----------

// Sets how an element is shown: "none" hides it, "block" or "flex" shows it.
function setDisplay(elementId, display) {
  document.getElementById(elementId).style.display = display;
}

// Shows or hides the loading spinner.
function showLoading(isLoading) {
  var loading = document.getElementById("loading");
  if (isLoading) {
    loading.className = "show";
  } else {
    loading.className = "";
  }
}


// ---------- Animations ----------

// Does the person prefer less movement? (a setting in their phone or computer)
function wantsLessMotion() {
  return window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

// Counts a number up from 0, e.g. 0 → 43, in about 0.8 seconds.
function countUp(element, target, suffix) {
  suffix = suffix || "";
  if (wantsLessMotion()) {
    element.textContent = target + suffix;
    return;
  }

  var startTime = null;

  // Draws one picture of the animation. The browser gives the current time "now".
  function step(now) {
    if (startTime == null) {
      startTime = now;
    }
    var progress = Math.min((now - startTime) / 800, 1);   // goes from 0 to 1
    var eased = 1 - Math.pow(1 - progress, 3);             // so it is fast first and slow at the end
    element.textContent = Math.round(target * eased) + suffix;
    if (progress < 1) {
      requestAnimationFrame(step);   // ask for the next picture
    }
  }
  requestAnimationFrame(step);
}


// ---------- Small message at the bottom of the screen ----------

var messageTimer = null;

// Hides the small message.
function hideMessage() {
  document.getElementById("message").className = "";
}

// Shows a small message for a few seconds. "isError" makes it look like an error.
function showMessage(text, isError) {
  var box = document.getElementById("message");
  box.textContent = text;
  if (isError) {
    box.className = "show error-message";
  } else {
    box.className = "show";
  }
  clearTimeout(messageTimer);   // forget the timer of an older message
  messageTimer = setTimeout(hideMessage, 3200);
}


// ---------- "Are you sure?" popup ----------
// Our own popup, because some browsers block the built-in confirm().

var actionAfterYes = null;   // the function to run if the person presses Yes

// Opens the popup and remembers what to do on "Yes".
function askConfirm(title, text, yesButtonText, actionToRun) {
  document.getElementById("confirm-title").textContent = title;
  document.getElementById("confirm-text").textContent = text;
  document.getElementById("confirm-yes-button").textContent = yesButtonText;
  actionAfterYes = actionToRun;
  setDisplay("confirm-popup", "flex");
}

// The "Yes" button: close the popup and do the action.
function confirmYes() {
  setDisplay("confirm-popup", "none");
  var action = actionAfterYes;
  actionAfterYes = null;
  if (action != null) {
    action();
  }
}

// The "No" button: close the popup and do nothing.
function confirmNo() {
  setDisplay("confirm-popup", "none");
  actionAfterYes = null;
}
