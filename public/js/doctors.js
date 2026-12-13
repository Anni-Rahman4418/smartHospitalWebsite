// ===================================================
// doctors.js
// The doctor list, and the booking popup.
// ===================================================


// Gets all doctors (with their free slots) from the server.
async function loadDoctors() {
  var answer = await callApi("GET", "/doctors");
  doctors = answer.doctors;
}


// Fills the "specialty" and "hospital" dropdowns.
function fillDropdowns() {
  var html = '<option value="">All specialties</option>';
  for (var s = 0; s < meta.specialties.length; s++) {
    html += '<option>' + safeText(meta.specialties[s]) + '</option>';
  }
  document.getElementById("specialty-filter").innerHTML = html;

  var hospitalHtml = '<option value="">All hospitals</option>';
  var staffHtml = '';
  for (var h = 0; h < meta.hospitals.length; h++) {
    var hospital = meta.hospitals[h];
    if (countDoctors(hospital.id) == 0) { continue; }   // skip hospitals with no doctors on the site
    var option = '<option value="' + hospital.id + '">' + safeText(hospital.name) + '</option>';
    hospitalHtml += option;
    staffHtml += option;
  }
  document.getElementById("hospital-filter").innerHTML = hospitalHtml;
  document.getElementById("staff-hospital").innerHTML = staffHtml;
}


// Distance from the chosen point to the doctor's hospital (null if no point yet).
function doctorDistance(doctor) {
  if (startPoint == null) { return null; }
  var hospital = findHospital(doctor.hospitalId);
  return distanceInKm(startPoint.lat, startPoint.lng, hospital.lat, hospital.lng);
}


// Makes the HTML for one doctor card. "index" makes the cards appear one after another.
function makeDoctorCard(doctor, index) {
  var hospital = findHospital(doctor.hospitalId);
  var distance = doctorDistance(doctor);

  var html = '<div class="box doctor-card" style="--i:' + Math.min(index, 12) + '">';
  html += '<div class="avatar">' + getInitials(doctor.name) + '</div>';
  html += '<div>';
  html += '<h3>' + safeText(doctor.name) + '</h3>';
  html += '<div class="specialty">' + safeText(doctor.specialty) + '</div>';
  if (doctor.degree) { html += '<div class="small">' + safeText(doctor.degree) + '</div>'; }
  html += '<div class="small">' + safeText(hospital.name) + ' · ' + safeText(hospital.area);
  if (distance != null) { html += ' · <b>' + showDistance(distance) + '</b>'; }
  html += '</div>';
  html += '</div>';

  html += '<div class="card-bottom">';
  if (doctor.freeCount > 0) {
    html += '<div class="small">Next free: <b>' + showDate(doctor.nextFree.date) + ', ' + showTime(doctor.nextFree.time) + '</b><br>';
    html += '<span class="green">' + doctor.freeCount + ' open slots</span></div>';
    html += '<button class="button" onclick="openBooking(\'' + doctor.id + '\')">Book</button>';
  } else {
    html += '<div class="small">No free slots this week</div>';
    html += '<button class="button" disabled>Book</button>';
  }
  html += '</div></div>';
  return html;
}


// Draws the doctor list using the search box and the filters.
function drawDoctors() {
  var search = document.getElementById("search-box").value.trim().toLowerCase();
  var specialty = document.getElementById("specialty-filter").value;
  var hospitalId = document.getElementById("hospital-filter").value;

  // 1. Keep only the doctors that match.
  var list = [];
  for (var i = 0; i < doctors.length; i++) {
    var doctor = doctors[i];
    var hospital = findHospital(doctor.hospitalId);
    if (specialty != "" && doctor.specialty != specialty) { continue; }
    if (hospitalId != "" && doctor.hospitalId != hospitalId) { continue; }
    if (search != "") {
      var allText = (doctor.name + " " + doctor.specialty + " " + hospital.name + " " + hospital.area).toLowerCase();
      if (!allText.includes(search)) { continue; }
    }
    list.push(doctor);
  }

  // 2. Nearest first (if we know the patient's area), otherwise most free slots first.
  if (startPoint != null) {
    list.sort(function (a, b) { return doctorDistance(a) - doctorDistance(b); });
  } else {
    list.sort(function (a, b) { return b.freeCount - a.freeCount; });
  }

  // 3. Make the HTML.
  var html = "";
  for (var d = 0; d < list.length; d++) { html += makeDoctorCard(list[d], d); }
  if (list.length == 0) { html = '<p class="box">No doctors match. Try a different name, specialty or hospital.</p>'; }
  document.getElementById("doctor-list").innerHTML = html;

  var hospitalsWithDoctors = 0;
  for (var h = 0; h < meta.hospitals.length; h++) {
    if (countDoctors(meta.hospitals[h].id) > 0) { hospitalsWithDoctors++; }
  }
  document.getElementById("doctor-summary").textContent = doctors.length + " doctors at " + hospitalsWithDoctors + " hospitals";
  document.getElementById("doctor-location").innerHTML = makeLocationBar("doctor-area");
}


// ---------- Booking popup ----------

// What the patient has chosen so far in the popup.
var booking = { doctorId: null, day: null, slotId: null, name: "", slots: [] };


async function openBooking(doctorId) {
  booking.doctorId = doctorId;
  booking.slotId = null;
  booking.slots = [];
  if (booking.name == "" && currentUser.name) { booking.name = currentUser.name; }

  document.getElementById("booking-popup").style.display = "flex";
  document.getElementById("booking-content").innerHTML = '<div class="spinner small-spinner"></div>';
  setStep(3);
  await loadSlots();
}

// Gets this doctor's slots from the server and draws the popup.
async function loadSlots() {
  try {
    var answer = await callApi("GET", "/doctors/" + booking.doctorId + "/slots");
    booking.slots = answer.slots;

    // Open on the first day that still has a free slot.
    var days = getBookingDays();
    if (booking.day == null || days.indexOf(booking.day) == -1 || freeOnDay(booking.day) == 0) {
      booking.day = null;
      if (days.length > 0) { booking.day = days[0]; }
      for (var i = 0; i < days.length; i++) {
        if (freeOnDay(days[i]) > 0) { booking.day = days[i]; break; }
      }
    }
    drawBooking();
  } catch (error) {
    document.getElementById("booking-content").innerHTML = '<p class="error">' + safeText(error.message) + '</p>';
  }
}

function closeBooking() {
  document.getElementById("booking-popup").style.display = "none";
  booking.day = null;
}

// The days (in order) that have slots.
function getBookingDays() {
  var days = [];
  for (var i = 0; i < booking.slots.length; i++) {
    if (days.indexOf(booking.slots[i].date) == -1) { days.push(booking.slots[i].date); }
  }
  return days;
}

function freeOnDay(day) {
  var count = 0;
  for (var i = 0; i < booking.slots.length; i++) {
    if (booking.slots[i].date == day && booking.slots[i].available) { count++; }
  }
  return count;
}

function chooseDay(day) { booking.day = day; booking.slotId = null; drawBooking(); }
function chooseSlot(slotId) { booking.slotId = slotId; drawBooking(); }
function nameTyped(input) { booking.name = input.value; }


// Draws the inside of the booking popup.
function drawBooking() {
  var doctor = findDoctor(booking.doctorId);
  var hospital = findHospital(doctor.hospitalId);

  var html = '<h2>' + safeText(doctor.name) + '</h2>';
  html += '<div class="specialty">' + safeText(doctor.specialty) + '</div>';
  var details = hospital.name + ', ' + hospital.address;
  if (doctor.degree) { details = doctor.degree + ' · ' + details; }
  html += '<p class="small">' + safeText(details) + '</p>';
  if (doctor.timeSource == "hospital") {
    html += '<p class="small time-note">Chamber days and time as listed on the hospital\'s website.</p>';
  } else {
    html += '<p class="small time-note">Chamber times are simulated for this project.</p>';
  }

  // Days
  var days = getBookingDays();
  html += '<h3>Choose a day</h3><div class="day-row">';
  for (var i = 0; i < days.length; i++) {
    var free = freeOnDay(days[i]);
    var dayClass = "day-button";
    if (days[i] == booking.day) { dayClass = "day-button selected"; }
    var freeText = "Full";
    if (free > 0) { freeText = free + " free"; }
    html += '<button class="' + dayClass + '" onclick="chooseDay(\'' + days[i] + '\')">' + showDate(days[i]) +
            '<small>' + freeText + '</small></button>';
  }
  if (days.length == 0) { html += '<p class="small">No slots in the next 7 days.</p>'; }
  html += '</div>';

  // Times on the chosen day
  html += '<h3>Choose a time</h3><div class="time-row">';
  var selectedSlot = null;
  for (var t = 0; t < booking.slots.length; t++) {
    var slot = booking.slots[t];
    if (slot.date != booking.day) { continue; }
    var timeClass = "time-button";
    if (slot.id == booking.slotId) { timeClass = "time-button selected"; selectedSlot = slot; }
    if (slot.available) {
      html += '<button class="' + timeClass + '" onclick="chooseSlot(\'' + slot.id + '\')">' + showTime(slot.time) + '</button>';
    } else {
      html += '<button class="' + timeClass + '" disabled>' + showTime(slot.time) + '</button>';
    }
  }
  html += '</div><p class="small">Crossed-out times are already booked or over.</p>';

  // Name and confirm
  html += '<form class="confirm-area" onsubmit="confirmBooking(event)">';
  html += '<label for="patient-name">Patient name</label>';
  html += '<input id="patient-name" value="' + safeText(booking.name) + '" oninput="nameTyped(this)" placeholder="Full name">';
  html += '<p class="small">Mobile: ' + safeText(currentUser.phone) + '</p>';
  if (selectedSlot != null) {
    html += '<button id="book-button" class="button full">Book ' + showDate(selectedSlot.date) + ', ' + showTime(selectedSlot.time) + '</button>';
  } else {
    html += '<button class="button full" disabled>Pick a time slot</button>';
  }
  html += '</form>';

  document.getElementById("booking-content").innerHTML = html;
}


// Runs when the patient presses "Book". The server makes sure nobody else has the slot.
async function confirmBooking(event) {
  event.preventDefault();
  var name = booking.name.trim();
  if (name.length < 2) { showMessage("Please write the patient's name.", true); return; }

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


// The animated "Appointment booked" popup.
function showSuccess(appointment) {
  document.getElementById("success-text").textContent =
    appointment.doctorName + ", " + showDate(appointment.date) + " at " + showTime(appointment.time) + " · " + appointment.hospitalName;
  var popup = document.getElementById("success-popup");
  popup.style.display = "flex";
  popup.classList.remove("play");
  void popup.offsetWidth;          // restart the animation
  popup.classList.add("play");
}

function closeSuccess() {
  document.getElementById("success-popup").style.display = "none";
  showPage("appointments");
}
