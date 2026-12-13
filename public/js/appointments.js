// ===================================================
// appointments.js
// "My appointments": the patient's bookings from the server, and cancelling.
// ===================================================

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


async function drawAppointments() {
  var list = document.getElementById("appointment-list");
  list.innerHTML = '<div class="spinner small-spinner"></div>';
  document.getElementById("appointment-summary").textContent = "Bookings for " + currentUser.phone;

  try {
    var answer = await callApi("GET", "/appointments/mine");
    var upcoming = [];
    var others = [];
    for (var i = 0; i < answer.appointments.length; i++) {
      var a = answer.appointments[i];
      if (a.upcoming) { upcoming.push(a); } else { others.push(a); }
    }
    upcoming.reverse();   // soonest first

    var html = "";
    if (upcoming.length == 0 && others.length == 0) {
      html = '<div class="box">No appointments yet. <a href="#" onclick="showPage(\'symptoms\'); return false;">Check your symptoms</a> and book a slot.</div>';
    }
    if (upcoming.length > 0) {
      html += '<h2 class="section-title">Upcoming</h2><div class="list">';
      for (var u = 0; u < upcoming.length; u++) { html += makeAppointmentCard(upcoming[u], u); }
      html += '</div>';
    }
    if (others.length > 0) {
      html += '<h2 class="section-title">Past and cancelled</h2><div class="list">';
      for (var o = 0; o < others.length; o++) { html += makeAppointmentCard(others[o], o); }
      html += '</div>';
    }
    list.innerHTML = html;
  } catch (error) {
    list.innerHTML = '<p class="error">' + safeText(error.message) + '</p>';
  }
}


function cancelAppointment(appointmentId) {
  askConfirm("Cancel this appointment?", "The slot will be opened for other patients.", "Yes, cancel it", async function () {
    try {
      await callApi("PATCH", "/appointments/" + appointmentId + "/cancel");
      showMessage("Appointment cancelled.", false);
    } catch (error) {
      showMessage(error.message, true);
    }
    drawAppointments();
  });
}
