// ===================================================
// time.js
// Date and time of Bangladesh (UTC+6).
// The online server uses a different time, so we add 6 hours to UTC.
// ===================================================

// Gives the time in Bangladesh right now.
// We add 6 hours to UTC, so we must read it with getUTC...().
function bangladeshNow() {
  const sixHours = 6 * 60 * 60 * 1000;   // in milliseconds
  return new Date(Date.now() + sixHours);
}

// Turns 5 into "05", so dates and times always have two digits.
function twoDigits(number) {
  if (number < 10) {
    return "0" + number;
  }
  return String(number);
}

// Makes a date text like "2026-12-14", because we save dates as text.
function dateToText(date) {
  const year = date.getUTCFullYear();
  const month = twoDigits(date.getUTCMonth() + 1);   // months start from 0
  const day = twoDigits(date.getUTCDate());
  return year + "-" + month + "-" + day;
}

// Turns a date text back into a Date, so we can do maths with it.
function textToDate(dateText) {
  return new Date(dateText + "T00:00:00Z");
}

// Gives today's date in Bangladesh.
function today() {
  return dateToText(bangladeshNow());
}

// Counts forward or back from a date: addDays("2026-12-14", 1) gives "2026-12-15".
function addDays(dateText, days) {
  const date = textToDate(dateText);
  date.setUTCDate(date.getUTCDate() + days);
  return dateToText(date);
}

// Gives the day of the week, to check if a doctor comes that day.
// 0 is Sunday, 1 is Monday ... 6 is Saturday.
function weekday(dateText) {
  const date = textToDate(dateText);
  return date.getUTCDay();
}

// Turns "17:30" into 1050 minutes, so we can compare and add times.
function timeToMinutes(time) {
  const parts = time.split(":");
  const hours = Number(parts[0]);
  const minutes = Number(parts[1]);
  return hours * 60 + minutes;
}

// Turns 1050 minutes back into "17:30".
function minutesToTime(totalMinutes) {
  const hour = Math.floor(totalMinutes / 60);
  const minute = totalMinutes % 60;   // what is left after the full hours
  return twoDigits(hour) + ":" + twoDigits(minute);
}

// Gives how many minutes have passed today in Bangladesh.
function minutesNow() {
  const now = bangladeshNow();
  return now.getUTCHours() * 60 + now.getUTCMinutes();
}

// Checks if a date and time is still coming, so nobody can book the past.
function isFuture(dateText, time) {
  const todayText = today();
  if (dateText > todayText) {
    return true;
  }
  if (dateText < todayText) {
    return false;
  }

  // It is today, so compare the time.
  return timeToMinutes(time) > minutesNow();
}

module.exports = {
  today: today,
  addDays: addDays,
  weekday: weekday,
  timeToMinutes: timeToMinutes,
  minutesToTime: minutesToTime,
  isFuture: isFuture
};
