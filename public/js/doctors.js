// ===================================================
// doctors.js
// The doctor list, and the booking popup.
// ===================================================


// Gets all doctors (with their free slots) from the server.
async function loadDoctors() {
  var answer = await callApi("GET", "/doctors");
  doctors = answer.doctors;
}


// ---------- Dropdowns ----------

// Makes the choices of the "specialty" dropdown.
function makeSpecialtyOptions() {
  var html = '<option value="">All specialties</option>';
  for (var i = 0; i < meta.specialties.length; i++) {
    html += '<option>' + safeText(meta.specialties[i]) + '</option>';
  }
  return html;
}

// Makes the choices of a "hospital" dropdown.
function makeHospitalOptions() {
  var html = "";
  for (var i = 0; i < meta.hospitals.length; i++) {
    var hospital = meta.hospitals[i];
    if (countDoctors(hospital.id) == 0) {
      continue;   // skip hospitals with no doctors on the site
    }
    html += '<option value="' + hospital.id + '">' + safeText(hospital.name) + '</option>';
  }
  return html;
}

// Fills the "specialty" and "hospital" dropdowns when the page opens.
function fillDropdowns() {
  var hospitalOptions = makeHospitalOptions();
  document.getElementById("specialty-filter").innerHTML = makeSpecialtyOptions();
  document.getElementById("hospital-filter").innerHTML = '<option value="">All hospitals</option>' + hospitalOptions;
  document.getElementById("staff-hospital").innerHTML = hospitalOptions;   // staff must choose one hospital
}


// ---------- Sorting ----------

// Distance from the chosen point to the doctor's hospital (null if no point yet).
function doctorDistance(doctor) {
  if (startPoint == null) {
    return null;
  }
  return distanceFromStart(findHospital(doctor.hospitalId));
}

// For sort(): a negative answer puts doctor "a" first, so the nearest comes first.
function compareByDistance(a, b) {
  return doctorDistance(a) - doctorDistance(b);
}

// For sort(): puts the doctor with the most free slots first.
function compareByFreeSlots(a, b) {
  return b.freeCount - a.freeCount;
}


// ---------- Doctor cards ----------

// The left side of a card: name, specialty, hospital and distance.
function makeDoctorInfo(doctor) {
  var hospital = findHospital(doctor.hospitalId);
  var distance = doctorDistance(doctor);

  var html = '<div>';
  html += '<h3>' + safeText(doctor.name) + '</h3>';
  html += '<div class="specialty">' + safeText(doctor.specialty) + '</div>';
  if (doctor.degree) {
    html += '<div class="small">' + safeText(doctor.degree) + '</div>';
  }
  html += '<div class="small">' + safeText(hospital.name) + ' · ' + safeText(hospital.area);
  if (distance != null) {
    html += ' · <b>' + showDistance(distance) + '</b>';
  }
  html += '</div>';
  html += '</div>';
  return html;
}

// The bottom of a card: the next free time and the "Book" button.
function makeCardBottom(doctor) {
  var html = '<div class="card-bottom">';
  if (doctor.freeCount > 0) {
    html += '<div class="small">Next free: <b>' + showDate(doctor.nextFree.date) + ', ' + showTime(doctor.nextFree.time) + '</b><br>';
    html += '<span class="green">' + doctor.freeCount + ' open slots</span></div>';
    html += '<button class="button" onclick="openBooking(\'' + doctor.id + '\')">Book</button>';
  } else {
    html += '<div class="small">No free slots this week</div>';
    html += '<button class="button" disabled>Book</button>';
  }
  html += '</div>';
  return html;
}

// Makes the HTML for one doctor card. "index" makes the cards appear one after another.
function makeDoctorCard(doctor, index) {
  // --i is used by animations.css for the delay. After card 12 the delay stops growing.
  var html = '<div class="box doctor-card" style="--i:' + Math.min(index, 12) + '">';
  html += '<div class="avatar">' + getInitials(doctor.name) + '</div>';
  html += makeDoctorInfo(doctor);
  html += makeCardBottom(doctor);
  html += '</div>';
  return html;
}

// Makes the cards for a list of doctors.
function makeDoctorCards(list) {
  var html = "";
  for (var i = 0; i < list.length; i++) {
    html += makeDoctorCard(list[i], i);
  }
  return html;
}


// ---------- Doctor list page ----------

// Does this doctor match the search box and the two dropdowns?
function matchesFilters(doctor, search, specialty, hospitalId) {
  if (specialty != "" && doctor.specialty != specialty) {
    return false;
  }
  if (hospitalId != "" && doctor.hospitalId != hospitalId) {
    return false;
  }
  if (search != "") {
    var hospital = findHospital(doctor.hospitalId);
    var allText = (doctor.name + " " + doctor.specialty + " " + hospital.name + " " + hospital.area).toLowerCase();
    if (!allText.includes(search)) {
      return false;
    }
  }
  return true;
}

// Keeps only the doctors that match what the patient searched for.
function getFilteredDoctors() {
  var search = document.getElementById("search-box").value.trim().toLowerCase();
  var specialty = document.getElementById("specialty-filter").value;
  var hospitalId = document.getElementById("hospital-filter").value;

  var list = [];
  for (var i = 0; i < doctors.length; i++) {
    if (matchesFilters(doctors[i], search, specialty, hospitalId)) {
      list.push(doctors[i]);
    }
  }
  return list;
}

// Draws the doctor list using the search box and the filters.
function drawDoctors() {
  var list = getFilteredDoctors();

  // Nearest first (if we know the patient's area), otherwise most free slots first.
  if (startPoint != null) {
    list.sort(compareByDistance);
  } else {
    list.sort(compareByFreeSlots);
  }

  var html = makeDoctorCards(list);
  if (list.length == 0) {
    html = '<p class="box">No doctors match. Try a different name, specialty or hospital.</p>';
  }
  document.getElementById("doctor-list").innerHTML = html;

  document.getElementById("doctor-summary").textContent = doctors.length + " doctors at " + countHospitalsWithDoctors() + " hospitals";
  document.getElementById("doctor-location").innerHTML = makeLocationBar("doctor-area");
}


// ---------- Booking popup: opening and closing ----------

// What the patient has chosen so far in the popup.
var booking = { doctorId: null, day: null, slotId: null, name: "", slots: [] };

// Opens the booking popup for one doctor.
async function openBooking(doctorId) {
  booking.doctorId = doctorId;
  booking.slotId = null;
  booking.slots = [];
  if (booking.name == "" && currentUser.name) {
    booking.name = currentUser.name;   // most people book for themselves
  }

  setDisplay("booking-popup", "flex");
  document.getElementById("booking-content").innerHTML = '<div class="spinner small-spinner"></div>';
  setStep(3);
  await loadSlots();
}

// Gets this doctor's slots from the server and draws the popup.
async function loadSlots() {
  try {
    var answer = await callApi("GET", "/doctors/" + booking.doctorId + "/slots");
    booking.slots = answer.slots;
    chooseStartDay();
    drawBooking();
  } catch (error) {
    document.getElementById("booking-content").innerHTML = '<p class="error">' + safeText(error.message) + '</p>';
  }
}

// Closes the booking popup.
function closeBooking() {
  setDisplay("booking-popup", "none");
  booking.day = null;
}


// ---------- Booking popup: days and times ----------

// Lists the days (in order) that have slots.
function getBookingDays() {
  var days = [];
  for (var i = 0; i < booking.slots.length; i++) {
    if (!days.includes(booking.slots[i].date)) {
      days.push(booking.slots[i].date);
    }
  }
  return days;
}

// Counts the free slots on one day.
function freeOnDay(day) {
  var count = 0;
  for (var i = 0; i < booking.slots.length; i++) {
    if (booking.slots[i].date == day && booking.slots[i].available) {
      count++;
    }
  }
  return count;
}

// Gives the first day with a free slot. If all days are full, gives the first day.
function findFirstFreeDay(days) {
  for (var i = 0; i < days.length; i++) {
    if (freeOnDay(days[i]) > 0) {
      return days[i];
    }
  }
  if (days.length > 0) {
    return days[0];
  }
  return null;
}

// Keeps the chosen day if it still has a free slot, otherwise picks another day.
function chooseStartDay() {
  var days = getBookingDays();
  if (booking.day == null || !days.includes(booking.day) || freeOnDay(booking.day) == 0) {
    booking.day = findFirstFreeDay(days);
  }
}

// Runs when a day button is pressed.
function chooseDay(day) {
  booking.day = day;
  booking.slotId = null;
  drawBooking();
}

// Runs when a time button is pressed.
function chooseSlot(slotId) {
  booking.slotId = slotId;
  drawBooking();
}

// Remembers the name, because the popup is drawn again after every click.
function nameTyped(input) {
  booking.name = input.value;
}

// Finds the time the patient picked (null if none).
function findSelectedSlot() {
  for (var i = 0; i < booking.slots.length; i++) {
    var slot = booking.slots[i];
    if (slot.date == booking.day && slot.id == booking.slotId) {
      return slot;
    }
  }
  return null;
}


// ---------- Booking popup: drawing ----------

// The top of the popup: who the doctor is and where.
function makePopupHeading(doctor) {
  var hospital = findHospital(doctor.hospitalId);

  var html = '<h2>' + safeText(doctor.name) + '</h2>';
  html += '<div class="specialty">' + safeText(doctor.specialty) + '</div>';
  var details = hospital.name + ', ' + hospital.address;
  if (doctor.degree) {
    details = doctor.degree + ' · ' + details;
  }
  html += '<p class="small">' + safeText(details) + '</p>';

  // Say honestly whether the chamber times are real or made up.
  if (doctor.timeSource == "hospital") {
    html += '<p class="small time-note">Chamber days and time as listed on the hospital\'s website.</p>';
  } else {
    html += '<p class="small time-note">Chamber times are simulated for this project.</p>';
  }
  return html;
}

// One button for one day, with the number of free slots.
function makeDayButton(day) {
  var free = freeOnDay(day);
  var dayClass = "day-button";
  if (day == booking.day) {
    dayClass = "day-button selected";
  }
  var freeText = "Full";
  if (free > 0) {
    freeText = free + " free";
  }
  return '<button class="' + dayClass + '" onclick="chooseDay(\'' + day + '\')">' + showDate(day) +
         '<small>' + freeText + '</small></button>';
}

// The "Choose a day" row.
function makeDayRow() {
  var days = getBookingDays();
  var html = '<h3>Choose a day</h3><div class="day-row">';
  for (var i = 0; i < days.length; i++) {
    html += makeDayButton(days[i]);
  }
  if (days.length == 0) {
    html += '<p class="small">No slots in the next 7 days.</p>';
  }
  html += '</div>';
  return html;
}

// One button for one time. A taken or past time cannot be pressed.
function makeTimeButton(slot) {
  var timeClass = "time-button";
  if (slot.id == booking.slotId) {
    timeClass = "time-button selected";
  }
  if (slot.available) {
    return '<button class="' + timeClass + '" onclick="chooseSlot(\'' + slot.id + '\')">' + showTime(slot.time) + '</button>';
  }
  return '<button class="' + timeClass + '" disabled>' + showTime(slot.time) + '</button>';
}

// The "Choose a time" row for the chosen day.
function makeTimeRow() {
  var html = '<h3>Choose a time</h3><div class="time-row">';
  for (var i = 0; i < booking.slots.length; i++) {
    if (booking.slots[i].date == booking.day) {
      html += makeTimeButton(booking.slots[i]);
    }
  }
  html += '</div><p class="small">Crossed-out times are already booked or over.</p>';
  return html;
}

// The patient name box and the "Book" button.
function makeConfirmForm() {
  var slot = findSelectedSlot();
  var html = '<form class="confirm-area" onsubmit="confirmBooking(event)">';
  html += '<label for="patient-name">Patient name</label>';
  html += '<input id="patient-name" value="' + safeText(booking.name) + '" oninput="nameTyped(this)" placeholder="Full name">';
  html += '<p class="small">Mobile: ' + safeText(currentUser.phone) + '</p>';
  if (slot != null) {
    html += '<button id="book-button" class="button full">Book ' + showDate(slot.date) + ', ' + showTime(slot.time) + '</button>';
  } else {
    html += '<button class="button full" disabled>Pick a time slot</button>';
  }
  html += '</form>';
  return html;
}

// Draws the inside of the booking popup.
function drawBooking() {
  var doctor = findDoctor(booking.doctorId);
  var html = makePopupHeading(doctor);
  html += makeDayRow();
  html += makeTimeRow();
  html += makeConfirmForm();
  document.getElementById("booking-content").innerHTML = html;
}


// ---------- Booking popup: confirming ----------

// Runs when the patient presses "Book". The server makes sure nobody else has the slot.
async function confirmBooking(event) {
  event.preventDefault();
  var name = booking.name.trim();
  if (name.length < 2) {
    showMessage("Please write the patient's name.", true);
    return;
  }

  // Turn the button off, so it cannot be pressed two times.
  var button = document.getElementById("book-button");
  button.disabled = true;
  button.textContent = "Booking…";

  try {
    var answer = await callApi("POST", "/appointments", { slotId: booking.slotId, patientName: name });
    closeBooking();
    showSuccess(answer.appointment);
  } catch (error) {
    showMessage(error.message, true);   // e.g. "Sorry, someone just booked this slot."
    booking.slotId = null;
    await loadSlots();                  // show the newest slots
  }
}

// Shows the animated "Appointment booked" popup.
function showSuccess(appointment) {
  document.getElementById("success-text").textContent =
    appointment.doctorName + ", " + showDate(appointment.date) + " at " + showTime(appointment.time) + " · " + appointment.hospitalName;

  var popup = document.getElementById("success-popup");
  popup.style.display = "flex";

  // To play the tick animation again: remove the class, then add it back.
  // Reading offsetWidth in between makes the browser notice the removal.
  popup.classList.remove("play");
  var width = popup.offsetWidth;
  popup.classList.add("play");
}

// Closes the success popup and shows "My appointments".
function closeSuccess() {
  setDisplay("success-popup", "none");
  showPage("appointments");
}
