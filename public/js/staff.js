// ===================================================
// staff.js
// The staff dashboard. All numbers come from the server (MongoDB).
// ===================================================

var staffFilter = "all";
var staffData = null;   // the server's last answer


// ---------- The number boxes ----------

// One small box with a number and its label. The number starts at 0.
function makeNumberBox(numberId, label) {
  return '<div class="number-box"><b id="' + numberId + '">0</b><span>' + label + '</span></div>';
}

// Draws the empty boxes. The first one is bigger and has the fill rate bar.
function drawNumberBoxes() {
  var html = '<div class="number-box main"><b id="num-fill">0%</b><span>Slot fill rate, next 7 days</span>' +
             '<div class="meter"><div id="fill-meter" style="width:0%"></div></div></div>';
  html += makeNumberBox("num-today", "Booked for today");
  html += makeNumberBox("num-booked", "Upcoming bookings");
  html += makeNumberBox("num-completed", "Completed");
  html += makeNumberBox("num-missed", "Missed (no-show)");
  html += makeNumberBox("num-rejected", "Rejected or cancelled");
  document.getElementById("staff-numbers").innerHTML = html;
}

// Makes a bar grow from 0 to its width (the CSS adds the movement).
// We wait two pictures, so the browser first draws the bar with width 0.
function growBar(element, percent) {
  // Gives the bar its real width.
  function setWidth() {
    element.style.width = percent + "%";
  }
  // Waits for one more picture before setting the width.
  function waitOneMore() {
    requestAnimationFrame(setWidth);
  }
  requestAnimationFrame(waitOneMore);
}

// Fills the boxes: the numbers count up and the fill bar grows.
function showNumbers(numbers) {
  countUp(document.getElementById("num-fill"), numbers.fillRate, "%");
  countUp(document.getElementById("num-today"), numbers.bookedToday);
  countUp(document.getElementById("num-booked"), numbers.booked);
  countUp(document.getElementById("num-completed"), numbers.completed);
  countUp(document.getElementById("num-missed"), numbers.missed);
  countUp(document.getElementById("num-rejected"), numbers.rejected + numbers.cancelled);
  growBar(document.getElementById("fill-meter"), numbers.fillRate);
}


// ---------- Bookings by specialty (bar chart) ----------

// Lists the specialty names, the one with the most bookings first.
function sortByTotal(totals) {
  // For sort(): a positive answer puts "b" before "a".
  function biggestFirst(a, b) {
    return totals[b] - totals[a];
  }

  var names = Object.keys(totals);   // the specialty names
  names.sort(biggestFirst);
  return names;
}

// One line of the chart. "biggest" is the number that fills the whole bar.
function makeBarRow(name, total, biggest) {
  return '<div class="bar-row"><span>' + safeText(name) + '</span>' +
         '<div class="bar"><div class="bar-fill" data-width="' + (total / biggest * 100) + '"></div></div>' +
         '<b>' + total + '</b></div>';
}

// Draws the bar chart and lets the bars grow.
function drawSpecialtyBars(totals) {
  var names = sortByTotal(totals);
  var biggest = 1;
  if (names.length > 0) {
    biggest = totals[names[0]];
  }

  var html = "";
  for (var i = 0; i < names.length; i++) {
    html += makeBarRow(names[i], totals[names[i]], biggest);
  }
  if (html == "") {
    html = '<p class="small">No bookings yet.</p>';
  }
  document.getElementById("specialty-bars").innerHTML = html;

  var bars = document.querySelectorAll("#specialty-bars .bar-fill");
  for (var b = 0; b < bars.length; b++) {
    growBar(bars[b], bars[b].getAttribute("data-width"));
  }
}


// ---------- The appointment table ----------

// The filter buttons above the table, each with its count.
function drawStaffFilters() {
  var filters = ["all", "booked", "completed", "missed", "rejected", "cancelled"];
  var html = "";
  for (var i = 0; i < filters.length; i++) {
    var number = staffData.numbers[filters[i]];
    if (filters[i] == "all") {
      number = staffData.appointments.length;
    }
    var chipClass = "chip";
    if (filters[i] == staffFilter) {
      chipClass = "chip selected";
    }
    html += '<button class="' + chipClass + '" onclick="setStaffFilter(\'' + filters[i] + '\')">' +
            capitalize(filters[i]) + ' (' + number + ')</button>';
  }
  document.getElementById("staff-filters").innerHTML = html;
}

// Order: coming bookings first (soonest at the top), then everything else (newest first).
function orderForTable(appointments) {
  var coming = [];
  var others = [];
  for (var i = 0; i < appointments.length; i++) {
    if (appointments[i].status == "booked") {
      coming.push(appointments[i]);
    } else {
      others.push(appointments[i]);
    }
  }
  coming.reverse();   // the server sends newest first, so reverse to get soonest first
  return coming.concat(others);   // join the two lists
}

// The Completed / Missed / Reject buttons of one appointment.
function makeActionButtons(appointmentId) {
  var html = '<button class="button small-button" onclick="staffSetStatus(\'' + appointmentId + '\', \'completed\')">Completed</button> ';
  html += '<button class="button light small-button" onclick="staffSetStatus(\'' + appointmentId + '\', \'missed\')">Missed</button> ';
  html += '<button class="button light small-button" onclick="staffSetStatus(\'' + appointmentId + '\', \'rejected\')">Reject</button>';
  return html;
}

// One row of the table. Only "booked" appointments get buttons.
function makeTableRow(appointment) {
  var html = '<tr>';
  html += '<td>' + showDate(appointment.date) + '<br>' + showTime(appointment.time) + '</td>';
  html += '<td>' + safeText(appointment.patientName) + '<br><span class="small">' + safeText(appointment.phone) + '</span></td>';
  html += '<td>' + safeText(appointment.doctorName) + '<br><span class="small">' + safeText(appointment.specialty) + '</span></td>';
  html += '<td><span class="status ' + appointment.status + '">' + capitalize(appointment.status) + '</span></td>';
  html += '<td>';
  if (appointment.status == "booked") {
    html += makeActionButtons(appointment.id);
  }
  html += '</td></tr>';
  return html;
}

// Draws the filter buttons and the table.
function drawStaffTable() {
  drawStaffFilters();

  var ordered = orderForTable(staffData.appointments);
  var rows = "";
  for (var i = 0; i < ordered.length; i++) {
    if (staffFilter == "all" || ordered[i].status == staffFilter) {
      rows += makeTableRow(ordered[i]);
    }
  }
  if (rows == "") {
    rows = '<tr><td colspan="5" class="small">No appointments here.</td></tr>';
  }

  var header = '<tr><th>When</th><th>Patient</th><th>Doctor</th><th>Status</th><th>Action</th></tr>';
  document.getElementById("staff-table").innerHTML = header + rows;
}

// Runs when a filter button is pressed.
function setStaffFilter(filter) {
  staffFilter = filter;
  drawStaffTable();
}


// ---------- Loading the dashboard and buttons ----------

// Gets the chosen hospital's numbers from the server and draws the dashboard.
async function drawStaff() {
  var hospitalId = document.getElementById("staff-hospital").value;
  try {
    // encodeURIComponent makes the text safe to put in an address.
    staffData = await callApi("GET", "/staff/dashboard?hospital=" + encodeURIComponent(hospitalId));
  } catch (error) {
    showMessage(error.message, true);
    return;
  }

  document.getElementById("staff-subtitle").textContent = staffData.hospital.name + " · " + staffData.hospital.address;
  drawNumberBoxes();
  showNumbers(staffData.numbers);
  drawSpecialtyBars(staffData.bySpecialty);
  drawStaffTable();
}

// Runs when Completed, Missed or Reject is pressed.
function staffSetStatus(appointmentId, newStatus) {
  // Sends the new status to the server and draws the dashboard again.
  async function save() {
    try {
      await callApi("PATCH", "/staff/appointments/" + appointmentId, { status: newStatus });
      showMessage("Marked as " + newStatus + ".", false);
    } catch (error) {
      showMessage(error.message, true);
    }
    drawStaff();
  }

  // Rejecting frees the slot, so ask "are you sure?" first.
  if (newStatus == "rejected") {
    askConfirm("Reject this appointment?", "The slot will be freed for other patients.", "Yes, reject", save);
  } else {
    save();
  }
}

// Makes new demo bookings on the server (runs after "Yes").
async function doReset() {
  showLoading(true);
  try {
    await callApi("POST", "/staff/reset");
    await loadDoctors();
    staffFilter = "all";
    await drawStaff();
    showMessage("Demo data reset.", false);
  } catch (error) {
    showMessage(error.message, true);
  }
  showLoading(false);
}

// The "Reset demo data" button. Asks "are you sure?" first.
function resetData() {
  askConfirm("Reset demo data?", "This deletes every booking and creates new sample bookings. Patient accounts are kept.", "Yes, reset", doReset);
}
