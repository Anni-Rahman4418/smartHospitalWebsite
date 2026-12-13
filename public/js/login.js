// ===================================================
// login.js
// "Who are you?", patient log in and create account, staff log in, log out.
// The server checks every login and keeps the accounts in MongoDB.
// ===================================================

// The person who is logged in, for example
// { role: "patient", name: "Anika Rahman", phone: "01712345678", area: "Mirpur" } or { role: "staff", name: "Hospital Staff" }.
var currentUser = null;


// ---------- "Who are you?" ----------

// Shows the patient box, the staff box, or (with "") the question again.
function chooseRole(role) {
  // First hide all three, then show only one.
  document.getElementById("role-choice").style.display = "none";
  document.getElementById("patient-box").style.display = "none";
  document.getElementById("staff-box").style.display = "none";

  if (role == "") { document.getElementById("role-choice").style.display = "block"; }
  if (role == "patient") { document.getElementById("patient-box").style.display = "block"; }
  if (role == "staff") { document.getElementById("staff-box").style.display = "block"; }

  if (role == "patient") { showPatientTab("login"); }
  if (role == "staff") { document.getElementById("staff-error").textContent = ""; }
}

// Shows the "login" or the "signup" form in the patient box.
function showPatientTab(tabName) {
  if (tabName == "signup") {
    document.getElementById("patient-login-form").style.display = "none";
    document.getElementById("patient-signup-form").style.display = "block";
    document.getElementById("tab-login").className = "tab";
    document.getElementById("tab-signup").className = "tab active";
    document.getElementById("signup-area").innerHTML = makeAreaOptions("");
  } else {
    document.getElementById("patient-login-form").style.display = "block";
    document.getElementById("patient-signup-form").style.display = "none";
    document.getElementById("tab-login").className = "tab active";
    document.getElementById("tab-signup").className = "tab";
  }
  document.getElementById("login-error").textContent = "";
  document.getElementById("signup-error").textContent = "";
}


// After any successful login: remember the token and the person, then open their first page.
async function loggedIn(answer) {
  saveToken(answer.token);
  currentUser = answer.user;
  if (currentUser.role == "patient") {
    setArea(currentUser.area);   // so the nearest doctors are shown first
    showPage("symptoms");
  } else {
    showPage("staff");
  }
}


// ---------- Create account ----------

async function patientSignup(event) {
  event.preventDefault();   // stop the page from reloading
  var errorBox = document.getElementById("signup-error");

  var name = document.getElementById("signup-name").value.trim();
  var phone = document.getElementById("signup-phone").value.trim();
  var area = document.getElementById("signup-area").value;
  var password = document.getElementById("signup-password").value;
  var password2 = document.getElementById("signup-password2").value;

  // Quick checks in the browser (the server checks everything again).
  if (password != password2) {
    errorBox.textContent = "The two passwords are not the same.";
    return;
  }

  try {
    var answer = await callApi("POST", "/accounts/signup", { name: name, phone: phone, area: area, password: password });
    document.getElementById("patient-signup-form").reset();
    errorBox.textContent = "";
    showMessage("Welcome, " + answer.user.name + "! Your account is ready.", false);
    loggedIn(answer);
  } catch (error) {
    errorBox.textContent = error.message;   // e.g. "An account with this number already exists."
  }
}


// ---------- Patient log in ----------

async function patientLogin(event) {
  event.preventDefault();
  var errorBox = document.getElementById("login-error");
  var phone = document.getElementById("login-phone").value.trim();
  var password = document.getElementById("login-password").value;

  try {
    var answer = await callApi("POST", "/accounts/login", { phone: phone, password: password });
    document.getElementById("patient-login-form").reset();
    errorBox.textContent = "";
    loggedIn(answer);
  } catch (error) {
    errorBox.textContent = error.message;
  }
}


// ---------- Staff log in ----------

async function staffLogin(event) {
  event.preventDefault();
  var errorBox = document.getElementById("staff-error");
  var email = document.getElementById("staff-email").value.trim();
  var password = document.getElementById("staff-password").value;

  try {
    var answer = await callApi("POST", "/accounts/staff-login", { email: email, password: password });
    errorBox.textContent = "";
    loggedIn(answer);
  } catch (error) {
    errorBox.textContent = error.message;
  }
}

function fillStaffLogin() {
  document.getElementById("staff-email").value = "staff@smarthospital.demo";
  document.getElementById("staff-password").value = "demo1234";
}


// ---------- Log out ----------

async function logout() {
  try { await callApi("POST", "/accounts/logout"); } catch (error) { }   // the token stops working on the server
  saveToken("");
  currentUser = null;
  startPoint = null;

  // Clear what the last patient typed, so the next person does not see it.
  booking.name = "";
  document.getElementById("symptom-text").value = "";
  document.getElementById("symptom-result").innerHTML = "";

  chooseRole("");
  showPage("login");
}


// ---------- When the page opens: is someone already logged in? ----------

async function loadCurrentUser() {
  if (getToken() == "") { return; }
  try {
    var answer = await callApi("GET", "/accounts/me");
    currentUser = answer.user;   // null if the token is old
    if (currentUser == null) { saveToken(""); }
    if (currentUser != null && currentUser.area) { setArea(currentUser.area); }
  } catch (error) {
    currentUser = null;
  }
}
