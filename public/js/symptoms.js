// ===================================================
// symptoms.js
// Step 1: the patient writes symptoms.
// Step 2: the server suggests a specialist.
// Step 3: the patient books one of the nearest doctors of that specialty.
// ===================================================

var lastSymptomResult = null;   // the server's last answer, so we can redraw it


// Highlights the current step (1, 2 or 3).
function setStep(stepNumber) {
  for (var i = 1; i <= 3; i++) {
    var stepBox = document.getElementById("step-" + i);
    if (i < stepNumber) { stepBox.className = "step done"; }
    else if (i == stepNumber) { stepBox.className = "step current"; }
    else { stepBox.className = "step"; }
  }
}

function useExample(text) {
  document.getElementById("symptom-text").value = text;
  checkSymptoms();
}

function checkSymptomsForm(event) {
  event.preventDefault();
  checkSymptoms();
}


// Sends the symptoms to the server and shows the answer.
async function checkSymptoms() {
  var text = document.getElementById("symptom-text").value.trim();
  if (text.length < 3) {
    showMessage("Please write your symptoms in a few words.", true);
    return;
  }

  var button = document.getElementById("symptom-button");
  button.disabled = true;
  button.textContent = "Checking…";
  try {
    lastSymptomResult = await callApi("POST", "/symptoms", { text: text });
    await loadDoctors();   // the newest free slots
    drawSymptomResult(false);
  } catch (error) {
    showMessage(error.message, true);
  }
  button.disabled = false;
  button.textContent = "Find the right specialist";
}


// Draws the result. "noScroll" is true when we only redraw it (e.g. after the area changes).
function drawSymptomResult(noScroll) {
  var result = lastSymptomResult;
  if (result == null) { return; }
  var html = "";

  // Emergency warning first.
  if (result.emergency) {
    html += '<div class="emergency-box">';
    html += '<h2>This may be an emergency</h2>';
    html += '<p>Go to the nearest hospital emergency department now, or call the national emergency number <b>999</b>.</p>';
    html += '<a class="emergency-button" href="tel:999">Call 999</a>';
    html += '</div>';
  }

  // If nothing matched, suggest a general doctor (Medicine).
  var specialties = result.specialties;
  if (specialties.length == 0) { specialties = [{ name: "Medicine", word: "" }]; }

  // Step 2: the suggested specialist(s).
  html += '<div class="box fade-in">';
  if (result.specialties.length > 0) {
    html += '<h2>Suggested specialist</h2><p class="small">Based on the words you used. This is not a diagnosis.</p>';
  } else {
    html += '<h2>No clear match</h2><p class="small">Please see a general physician (Medicine) first. This is not a diagnosis.</p>';
  }
  for (var i = 0; i < specialties.length; i++) {
    html += '<span class="specialty-tag">' + safeText(specialties[i].name);
    if (specialties[i].word != "") { html += ' <small>("' + safeText(specialties[i].word) + '")</small>'; }
    html += '</span>';
  }
  html += '</div>';

  // Step 3: doctors of those specialties, nearest first.
  var matching = [];
  for (var d = 0; d < doctors.length; d++) {
    for (var s = 0; s < specialties.length; s++) {
      if (doctors[d].specialty == specialties[s].name) { matching.push(doctors[d]); }
    }
  }
  if (startPoint != null) {
    matching.sort(function (a, b) { return doctorDistance(a) - doctorDistance(b); });
  }

  html += '<h2 class="section-title">Choose a doctor and book a slot</h2>';
  html += makeLocationBar("symptom-area");
  html += '<div class="card-grid">';
  for (var m = 0; m < matching.length; m++) { html += makeDoctorCard(matching[m], m); }
  html += '</div>';
  html += '<p class="small">Not what you need? <a href="#" onclick="showPage(\'doctors\'); return false;">Browse all doctors</a></p>';

  document.getElementById("symptom-result").innerHTML = html;
  setStep(2);
  if (!noScroll) {
    var scrollType = "smooth";
    if (wantsLessMotion()) { scrollType = "auto"; }
    document.getElementById("symptom-result").scrollIntoView({ behavior: scrollType });
  }
}
