// ===================================================
// staff.js
// The staff dashboard. All numbers come from the server (MongoDB).
// ===================================================

var staffFilter = "all";
var staffData = null;   // the server's last answer


async function drawStaff() {
  var hospitalId = document.getElementById("staff-hospital").value;
  try {
    staffData = await callApi("GET", "/staff/dashboard?hospital=" + encodeURIComponent(hospitalId));
  } catch (error) {
    showMessage(error.message, true);
    return;
  }

  var n = staffData.numbers;
  document.getElementById("staff-subtitle").textContent = staffData.hospital.name + " · " + staffData.hospital.address;

  // The number boxes (they count up).
  var html = '';
  html += '<div class="number-box main"><b id="num-fill">0%</b><span>Slot fill rate, next 7 days</span>' +
          '<div class="meter"><div id="fill-meter" style="width:0%"></div></div></div>';
  html += '<div class="number-box"><b id="num-today">0</b><span>Booked for today</span></div>';
  html += '<div class="number-box"><b id="num-booked">0</b><span>Upcoming bookings</span></div>';
  html += '<div class="number-box"><b id="num-completed">0</b><span>Completed</span></div>';
  html += '<div class="number-box"><b id="num-missed">0</b><span>Missed (no-show)</span></div>';
  html += '<div class="number-box"><b id="num-rejected">0</b><span>Rejected or cancelled</span></div>';
  document.getElementById("staff-numbers").innerHTML = html;

  countUp(document.getElementById("num-fill"), n.fillRate, "%");
  countUp(document.getElementById("num-today"), n.bookedToday);
  countUp(document.getElementById("num-booked"), n.booked);
  countUp(document.getElementById("num-completed"), n.completed);
  countUp(document.getElementById("num-missed"), n.missed);
  countUp(document.getElementById("num-rejected"), n.rejected + n.cancelled);
  growBar(document.getElementById("fill-meter"), n.fillRate);

  drawSpecialtyBars(staffData.bySpecialty);
  drawStaffTable();
}


// Makes a bar grow from 0 to its width (the CSS adds the movement).
function growBar(element, percent) {
  requestAnimationFrame(function () {
    requestAnimationFrame(function () { element.style.width = percent + "%"; });
  });
}


// Bar chart: bookings by specialty, biggest first.
function drawSpecialtyBars(totals) {
  var names = Object.keys(totals);
  names.sort(function (a, b) { return totals[b] - totals[a]; });
  var biggest = 1;
  if (names.length > 0) { biggest = totals[names[0]]; }

  var html = "";
  for (var i = 0; i < names.length; i++) {
    html += '<div class="bar-row"><span>' + safeText(names[i]) + '</span>' +
            '<div class="bar"><div class="bar-fill" data-width="' + (totals[names[i]] / biggest * 100) + '"></div></div>' +
            '<b>' + totals[names[i]] + '</b></div>';
  }
  if (html == "") { html = '<p class="small">No bookings yet.</p>'; }
  document.getElementById("specialty-bars").innerHTML = html;

  var bars = document.querySelectorAll("#specialty-bars .bar-fill");
  for (var b = 0; b < bars.length; b++) { growBar(bars[b], bars[b].getAttribute("data-width")); }
}


// The appointment table, with filter buttons and status buttons.
function drawStaffTable() {
  var appointments = staffData.appointments;
  var n = staffData.numbers;

  var filters = ["all", "booked", "completed", "missed", "rejected", "cancelled"];
  var filterHtml = "";
  for (var f = 0; f < filters.length; f++) {
    var number = n[filters[f]];
    if (filters[f] == "all") { number = appointments.length; }
    var chipClass = "chip";
    if (filters[f] == staffFilter) { chipClass = "chip selected"; }
    filterHtml += '<button class="' + chipClass + '" onclick="setStaffFilter(\'' + filters[f] + '\')">' +
                  capitalize(filters[f]) + ' (' + number + ')</button>';
  }
  document.getElementById("staff-filters").innerHTML = filterHtml;

  // Order: coming bookings first (soonest at the top), then everything else (newest first).
  var coming = [];
  var others = [];
  for (var c = 0; c < appointments.length; c++) {
    if (appointments[c].status == "booked") { coming.push(appointments[c]); } else { others.push(appointments[c]); }
  }
  coming.reverse();   // the server sends newest first, so reverse to get soonest first
  var ordered = coming.concat(others);

  var html = '<tr><th>When</th><th>Patient</th><th>Doctor</th><th>Status</th><th>Action</th></tr>';
  var shown = 0;
  for (var i = 0; i < ordered.length; i++) {
    var a = ordered[i];
    if (staffFilter != "all" && a.status != staffFilter) { continue; }
    shown++;
    html += '<tr>';
    html += '<td>' + showDate(a.date) + '<br>' + showTime(a.time) + '</td>';
    html += '<td>' + safeText(a.patientName) + '<br><span class="small">' + safeText(a.phone) + '</span></td>';
    html += '<td>' + safeText(a.doctorName) + '<br><span class="small">' + safeText(a.specialty) + '</span></td>';
    html += '<td><span class="status ' + a.status + '">' + capitalize(a.status) + '</span></td>';
    html += '<td>';
    if (a.status == "booked") {
      html += '<button class="button small-button" onclick="staffSetStatus(\'' + a.id + '\', \'completed\')">Completed</button> ';
      html += '<button class="button light small-button" onclick="staffSetStatus(\'' + a.id + '\', \'missed\')">Missed</button> ';
      html += '<button class="button light small-button" onclick="staffSetStatus(\'' + a.id + '\', \'rejected\')">Reject</button>';
    }
    html += '</td></tr>';
  }
  if (shown == 0) { html += '<tr><td colspan="5" class="small">No appointments here.</td></tr>'; }
  document.getElementById("staff-table").innerHTML = html;
}

function setStaffFilter(filter) {
  staffFilter = filter;
  drawStaffTable();
}


// Completed / Missed / Reject buttons.
async function staffSetStatus(appointmentId, newStatus) {
  async function save() {
    try {
      await callApi("PATCH", "/staff/appointments/" + appointmentId, { status: newStatus });
      showMessage("Marked as " + newStatus + ".", false);
    } catch (error) {
      showMessage(error.message, true);
    }
    drawStaff();
  }

  if (newStatus == "rejected") {
    askConfirm("Reject this appointment?", "The slot will be freed for other patients.", "Yes, reject", save);
  } else {
    save();
  }
}


function resetData() {
  askConfirm("Reset demo data?", "This deletes every booking and creates new sample bookings. Patient accounts are kept.", "Yes, reset", async function () {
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
  });
}
