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
    if (i < stepNumber) {
      stepBox.className = "step done";
    } else if (i == stepNumber) {
      stepBox.className = "step current";
    } else {
      stepBox.className = "step";
    }
  }
}

// An example button: puts the example in the box and checks it.
function useExample(text) {
  document.getElementById("symptom-text").value = text;
  checkSymptoms();
}

// Runs when the symptom form is sent.
function checkSymptomsForm(event) {
  event.preventDefault();   // stop the page from reloading
  checkSymptoms();
}

// Turns the check button off while we wait, so it cannot be pressed two times.
function setCheckButtonBusy(isBusy) {
  var button = document.getElementById("symptom-button");
  button.disabled = isBusy;
  if (isBusy) {
    button.textContent = "Checking…";
  } else {
    button.textContent = "Find the right specialist";
  }
}

// Sends the symptoms to the server and shows the answer.
async function checkSymptoms() {
  var text = document.getElementById("symptom-text").value.trim();
  if (text.length < 3) {
    showMessage("Please write your symptoms in a few words.", true);
    return;
  }

  setCheckButtonBusy(true);
  try {
    lastSymptomResult = await callApi("POST", "/symptoms", { text: text });
    await loadDoctors();   // the newest free slots
    drawSymptomResult(false);
  } catch (error) {
    showMessage(error.message, true);
  }
  setCheckButtonBusy(false);
}


// ---------- Drawing the result ----------

// The red warning with the 999 button.
function makeEmergencyBox() {
  var html = '<div class="emergency-box">';
  html += '<h2>This may be an emergency</h2>';
  html += '<p>Go to the nearest hospital emergency department now, or call the national emergency number <b>999</b>.</p>';
  html += '<a class="emergency-button" href="tel:999">Call 999</a>';
  html += '</div>';
  return html;
}

// Step 2: the box with the suggested specialist(s).
// "foundMatch" is false when no words matched.
function makeSpecialtyBox(specialties, foundMatch) {
  var html = '<div class="box fade-in">';
  if (foundMatch) {
    html += '<h2>Suggested specialist</h2><p class="small">Based on the words you used. This is not a diagnosis.</p>';
  } else {
    html += '<h2>No clear match</h2><p class="small">Please see a general physician (Medicine) first. This is not a diagnosis.</p>';
  }
  for (var i = 0; i < specialties.length; i++) {
    html += '<span class="specialty-tag">' + safeText(specialties[i].name);
    if (specialties[i].word != "") {
      html += ' <small>("' + safeText(specialties[i].word) + '")</small>';
    }
    html += '</span>';
  }
  html += '</div>';
  return html;
}

// Finds the doctors of the suggested specialties, nearest first.
function findDoctorsFor(specialties) {
  var matching = [];
  for (var d = 0; d < doctors.length; d++) {
    for (var s = 0; s < specialties.length; s++) {
      if (doctors[d].specialty == specialties[s].name) {
        matching.push(doctors[d]);
      }
    }
  }
  if (startPoint != null) {
    matching.sort(compareByDistance);
  }
  return matching;
}

// Moves the screen down to the result.
function scrollToSymptomResult() {
  var scrollType = "smooth";
  if (wantsLessMotion()) {
    scrollType = "auto";
  }
  document.getElementById("symptom-result").scrollIntoView({ behavior: scrollType });
}

// Draws the result. "noScroll" is true when we only redraw it (e.g. after the area changes).
function drawSymptomResult(noScroll) {
  var result = lastSymptomResult;
  if (result == null) {
    return;
  }
  var html = "";

  // Emergency warning first.
  if (result.emergency) {
    html += makeEmergencyBox();
  }

  // If nothing matched, suggest a general doctor (Medicine).
  var specialties = result.specialties;
  if (specialties.length == 0) {
    specialties = [{ name: "Medicine", word: "" }];
  }
  html += makeSpecialtyBox(specialties, result.specialties.length > 0);

  // Step 3: the doctors.
  html += '<h2 class="section-title">Choose a doctor and book a slot</h2>';
  html += makeLocationBar("symptom-area");
  html += '<div class="card-grid">';
  html += makeDoctorCards(findDoctorsFor(specialties));
  html += '</div>';
  html += '<p class="small">Not what you need? <a href="#" onclick="showPage(\'doctors\'); return false;">Browse all doctors</a></p>';

  document.getElementById("symptom-result").innerHTML = html;
  setStep(2);
  if (!noScroll) {
    scrollToSymptomResult();
  }
}
