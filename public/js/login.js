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
  setDisplay("role-choice", "none");
  setDisplay("patient-box", "none");
  setDisplay("staff-box", "none");

  if (role == "") {
    setDisplay("role-choice", "block");
  }
  if (role == "patient") {
    setDisplay("patient-box", "block");
    showPatientTab("login");
  }
  if (role == "staff") {
    setDisplay("staff-box", "block");
    document.getElementById("staff-error").textContent = "";
  }
}

// Shows the "login" or the "signup" form in the patient box.
function showPatientTab(tabName) {
  if (tabName == "signup") {
    setDisplay("patient-login-form", "none");
    setDisplay("patient-signup-form", "block");
    document.getElementById("tab-login").className = "tab";
    document.getElementById("tab-signup").className = "tab active";
    document.getElementById("signup-area").innerHTML = makeAreaOptions("");
  } else {
    setDisplay("patient-login-form", "block");
    setDisplay("patient-signup-form", "none");
    document.getElementById("tab-login").className = "tab active";
    document.getElementById("tab-signup").className = "tab";
  }
  // Remove old error messages.
  document.getElementById("login-error").textContent = "";
  document.getElementById("signup-error").textContent = "";
}

// After any successful login: remember the token and the person, then open their first page.
function loggedIn(answer) {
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

// Runs when the "Create account" form is sent.
async function patientSignup(event) {
  event.preventDefault();   // stop the page from reloading
  var errorBox = document.getElementById("signup-error");

  var name = document.getElementById("signup-name").value.trim();
  var phone = document.getElementById("signup-phone").value.trim();
  var area = document.getElementById("signup-area").value;
  var password = document.getElementById("signup-password").value;
  var password2 = document.getElementById("signup-password2").value;

  // Quick check in the browser (the server checks everything else).
  if (password != password2) {
    errorBox.textContent = "The two passwords are not the same.";
    return;
  }

  try {
    var answer = await callApi("POST", "/accounts/signup", { name: name, phone: phone, area: area, password: password });
    document.getElementById("patient-signup-form").reset();   // empty the form
    errorBox.textContent = "";
    showMessage("Welcome, " + answer.user.name + "! Your account is ready.", false);
    loggedIn(answer);
  } catch (error) {
    errorBox.textContent = error.message;   // e.g. "An account with this number already exists."
  }
}


// ---------- Patient log in ----------

// Runs when the patient log in form is sent.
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

// Runs when the staff log in form is sent.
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

// The "fill in" link: types the demo staff login for you.
function fillStaffLogin() {
  document.getElementById("staff-email").value = "staff@smarthospital.demo";
  document.getElementById("staff-password").value = "demo1234";
}


// ---------- Log out ----------

// Clears what the last patient typed, so the next person does not see it.
function clearPatientData() {
  startPoint = null;
  booking.name = "";
  document.getElementById("symptom-text").value = "";
  document.getElementById("symptom-result").innerHTML = "";
}

// Runs when "Log out" is pressed.
async function logout() {
  try {
    await callApi("POST", "/accounts/logout");   // the token stops working on the server
  } catch (error) {
    // Even if the server cannot be reached, we still log out in the browser.
  }
  saveToken("");
  currentUser = null;
  clearPatientData();

  chooseRole("");
  showPage("login");
}


// ---------- When the page opens: is someone already logged in? ----------

// Asks the server who the saved token belongs to.
async function loadCurrentUser() {
  if (getToken() == "") {
    return;
  }
  try {
    var answer = await callApi("GET", "/accounts/me");
    currentUser = answer.user;   // null if the token is old
    if (currentUser == null) {
      saveToken("");
    }
    if (currentUser != null && currentUser.area) {
      setArea(currentUser.area);
    }
  } catch (error) {
    currentUser = null;
  }
}
