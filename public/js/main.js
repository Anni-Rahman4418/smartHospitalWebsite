// ===================================================
// main.js
// Switching between pages, the top menu, and starting the website.
// This file is loaded last, so all other functions already exist.
// ===================================================

var PAGES = ["login", "symptoms", "doctors", "appointments", "map", "staff"];
var currentPage = "login";

var PATIENT_MENU = [["symptoms", "Symptoms"], ["doctors", "Doctors"], ["appointments", "My appointments"], ["map", "Hospitals map"]];
var STAFF_MENU = [["staff", "Dashboard"], ["map", "Hospitals map"]];


function canOpen(pageName) {
  if (currentUser == null) { return pageName == "login"; }
  if (currentUser.role == "staff") { return pageName == "staff" || pageName == "map"; }
  return pageName == "symptoms" || pageName == "doctors" || pageName == "appointments" || pageName == "map";
}

function homePage() {
  if (currentUser == null) { return "login"; }
  if (currentUser.role == "staff") { return "staff"; }
  return "symptoms";
}

function goHome() {
  showPage(homePage());
}


// Shows one page (with a small fade-in) and hides the others.
async function showPage(pageName) {
  if (!canOpen(pageName)) { pageName = homePage(); }
  currentPage = pageName;

  for (var i = 0; i < PAGES.length; i++) {
    var page = document.getElementById("page-" + PAGES[i]);
    page.classList.remove("show");
    if (PAGES[i] == pageName) {
      void page.offsetWidth;        // restart the fade-in animation
      page.classList.add("show");
    }
  }
  drawMenu(pageName);
  window.scrollTo(0, 0);

  // Draw the content of the page.
  try {
    if (pageName == "login") { drawLoginStats(); }
    if (pageName == "symptoms" && document.getElementById("symptom-result").innerHTML == "") { setStep(1); }
    if (pageName == "doctors") { await loadDoctors(); drawDoctors(); }
    if (pageName == "appointments") { await drawAppointments(); }
    if (pageName == "map") { drawMap(); }
    if (pageName == "staff") { await drawStaff(); }
  } catch (error) {
    showMessage(error.message, true);
  }
}


// Draws the open page again (used when the patient's area changes).
function refreshCurrentPage() {
  if (currentPage == "symptoms") { drawSymptomResult(true); }
  if (currentPage == "doctors") { drawDoctors(); }
  if (currentPage == "map") { drawMap(); }
}


// The numbers on the first page count up.
function drawLoginStats() {
  var freeSlots = 0;
  var hospitalsWithDoctors = 0;
  for (var i = 0; i < doctors.length; i++) { freeSlots += doctors[i].freeCount; }
  for (var h = 0; h < meta.hospitals.length; h++) {
    if (countDoctors(meta.hospitals[h].id) > 0) { hospitalsWithDoctors++; }
  }
  countUp(document.getElementById("stat-doctors"), doctors.length);
  countUp(document.getElementById("stat-hospitals"), hospitalsWithDoctors);
  countUp(document.getElementById("stat-slots"), freeSlots);
}


// The menu at the top, the user's name and the logout button.
function drawMenu(activePage) {
  var menu = [];
  if (currentUser != null) {
    if (currentUser.role == "staff") { menu = STAFF_MENU; }
    else { menu = PATIENT_MENU; }
  }

  var html = "";
  for (var i = 0; i < menu.length; i++) {
    var buttonClass = "menu-button";
    if (menu[i][0] == activePage) { buttonClass = "menu-button active"; }
    html += '<button class="' + buttonClass + '" onclick="showPage(\'' + menu[i][0] + '\')">' + menu[i][1] + '</button>';
  }
  document.getElementById("menu").innerHTML = html;

  var userText = "";
  var logoutDisplay = "none";
  if (currentUser != null) {
    logoutDisplay = "inline-block";
    userText = currentUser.name;
    if (currentUser.role != "staff") { userText = userText + " · " + currentUser.phone; }
  }
  document.getElementById("user-text").textContent = userText;
  document.getElementById("logout-button").style.display = logoutDisplay;
}


// Starts the website: get the hospitals and doctors, check who is logged in, open the first page.
async function startApp() {
  showLoading(true);
  try {
    meta = await callApi("GET", "/meta");
    await loadDoctors();
    await loadCurrentUser();
    fillDropdowns();
  } catch (error) {
    showMessage(error.message, true);
  }
  showLoading(false);
  showPage(homePage());
}

startApp();
