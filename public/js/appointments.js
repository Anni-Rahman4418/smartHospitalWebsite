// ===================================================
// appointments.js
// "My appointments": the patient's bookings from the server, and cancelling.
// ===================================================

// Makes the HTML for one appointment. "index" makes the cards appear one after another.
function makeAppointmentCard(appointment, index) {
  var html = '<div class="box appointment-card" style="--i:' + Math.min(index, 12) + '">';
  html += '<div>';
  html += '<div class="big-text">' + showDate(appointment.date) + ', ' + showTime(appointment.time) + '</div>';
  html += '<div><b>' + safeText(appointment.doctorName) + '</b> · <span class="specialty">' + safeText(appointment.specialty) + '</span></div>';
  html += '<div class="small">' + safeText(appointment.hospitalName) + ', ' + safeText(appointment.hospitalAddress) +
          ' · Patient: ' + safeText(appointment.patientName) + '</div>';
  html += '</div>';

  html += '<div class="right">';
  html += '<span class="status ' + appointment.status + '">' + capitalize(appointment.status) + '</span>';
  if (appointment.upcoming) {
    html += '<br><button class="button light small-button" onclick="cancelAppointment(\'' + appointment.id + '\')">Cancel</button>';
  }
  html += '</div></div>';
  return html;
}

// Makes a heading with its cards. Gives "" if the list is empty.
function makeAppointmentSection(title, list) {
  if (list.length == 0) {
    return "";
  }
  var html = '<h2 class="section-title">' + title + '</h2><div class="list">';
  for (var i = 0; i < list.length; i++) {
    html += makeAppointmentCard(list[i], i);
  }
  html += '</div>';
  return html;
}

// Splits the appointments into "upcoming" and "past and cancelled".
function makeAppointmentList(appointments) {
  if (appointments.length == 0) {
    return '<div class="box">No appointments yet. <a href="#" onclick="showPage(\'symptoms\'); return false;">Check your symptoms</a> and book a slot.</div>';
  }

  var upcoming = [];
  var others = [];
  for (var i = 0; i < appointments.length; i++) {
    if (appointments[i].upcoming) {
      upcoming.push(appointments[i]);
    } else {
      others.push(appointments[i]);
    }
  }
  upcoming.reverse();   // the server sends newest first, so reverse to get soonest first

  return makeAppointmentSection("Upcoming", upcoming) + makeAppointmentSection("Past and cancelled", others);
}

// Gets my appointments from the server and draws the page.
async function drawAppointments() {
  var list = document.getElementById("appointment-list");
  list.innerHTML = '<div class="spinner small-spinner"></div>';
  document.getElementById("appointment-summary").textContent = "Bookings for " + currentUser.phone;

  try {
    var answer = await callApi("GET", "/appointments/mine");
    list.innerHTML = makeAppointmentList(answer.appointments);
  } catch (error) {
    list.innerHTML = '<p class="error">' + safeText(error.message) + '</p>';
  }
}

// Runs when "Cancel" is pressed. Asks "are you sure?" first.
function cancelAppointment(appointmentId) {
  // This runs only if the patient presses "Yes".
  async function cancelNow() {
    try {
      await callApi("PATCH", "/appointments/" + appointmentId + "/cancel");
      showMessage("Appointment cancelled.", false);
    } catch (error) {
      showMessage(error.message, true);
    }
    drawAppointments();
  }

  askConfirm("Cancel this appointment?", "The slot will be opened for other patients.", "Yes, cancel it", cancelNow);
}
