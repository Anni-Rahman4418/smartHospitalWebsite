// ===================================================
// time.js
// Date and time of Bangladesh.
// The online server uses a different time, so we add 6 hours to UTC.
// ===================================================

// The time in Bangladesh right now.
// We must use getUTC...() to read it.
function bangladeshNow() {
  const sixHours = 6 * 60 * 60 * 1000;   // in milliseconds
  return new Date(Date.now() + sixHours);
}

// 5 becomes "05".
function twoDigits(number) {
  if (number < 10) {
    return "0" + number;
  }
  return String(number);
}

// Makes a date text like "2026-12-14".
function dateToText(date) {
  const year = date.getUTCFullYear();
  const month = twoDigits(date.getUTCMonth() + 1);   // months start from 0
  const day = twoDigits(date.getUTCDate());
  return year + "-" + month + "-" + day;
}

function today() {
  return dateToText(bangladeshNow());
}

// addDays("2026-12-14", 1) gives "2026-12-15".
function addDays(dateText, days) {
  const date = new Date(dateText + "T00:00:00Z");
  date.setUTCDate(date.getUTCDate() + days);
  return dateToText(date);
}

// 0 is Sunday, 1 is Monday ... 6 is Saturday.
function weekday(dateText) {
  const date = new Date(dateText + "T00:00:00Z");
  return date.getUTCDay();
}

// "17:30" becomes 1050 minutes.
function timeToMinutes(time) {
  const parts = time.split(":");
  return Number(parts[0]) * 60 + Number(parts[1]);
}

// 1050 minutes becomes "17:30".
function minutesToTime(minutes) {
  const hour = Math.floor(minutes / 60);
  const minute = minutes % 60;
  return twoDigits(hour) + ":" + twoDigits(minute);
}

// Is this date and time still coming?
function isFuture(dateText, time) {
  const todayText = today();
  if (dateText > todayText) {
    return true;
  }
  if (dateText < todayText) {
    return false;
  }

  // It is today, so compare the time.
  const now = bangladeshNow();
  const nowMinutes = now.getUTCHours() * 60 + now.getUTCMinutes();
  return timeToMinutes(time) > nowMinutes;
}

module.exports = {
  today: today,
  addDays: addDays,
  weekday: weekday,
  timeToMinutes: timeToMinutes,
  minutesToTime: minutesToTime,
  isFuture: isFuture
};
