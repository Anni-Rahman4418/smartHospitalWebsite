// ===================================================
// main.js
// Switching between pages, the top menu, and starting the website.
// This file is loaded last, so all other functions already exist.
// ===================================================

var PAGES = ["login", "symptoms", "doctors", "appointments", "map", "staff"];
var currentPage = "login";

// Each menu item is [page name, text on the button].
var PATIENT_MENU = [["symptoms", "Symptoms"], ["doctors", "Doctors"], ["appointments", "My appointments"], ["map", "Hospitals map"]];
var STAFF_MENU = [["staff", "Dashboard"], ["map", "Hospitals map"]];


// ---------- Which page is allowed ----------

// May the person who is logged in (or not) open this page?
function canOpen(pageName) {
  if (currentUser == null) {
    return pageName == "login";
  }
  if (currentUser.role == "staff") {
    return pageName == "staff" || pageName == "map";
  }
  return pageName == "symptoms" || pageName == "doctors" || pageName == "appointments" || pageName == "map";
}

// The first page for this person.
function homePage() {
  if (currentUser == null) {
    return "login";
  }
  if (currentUser.role == "staff") {
    return "staff";
  }
  return "symptoms";
}

// Runs when the logo is clicked.
function goHome() {
  showPage(homePage());
}


// ---------- Showing a page ----------

// Hides all pages except this one, which fades in.
function switchPageSection(pageName) {
  for (var i = 0; i < PAGES.length; i++) {
    var page = document.getElementById("page-" + PAGES[i]);
    page.classList.remove("show");
    if (PAGES[i] == pageName) {
      // Reading offsetWidth makes the browser notice that "show" was removed,
      // so the fade-in animation starts again.
      var width = page.offsetWidth;
      page.classList.add("show");
    }
  }
}

// Fills the page with its content.
async function drawPageContent(pageName) {
  if (pageName == "login") {
    drawLoginStats();
  }
  if (pageName == "symptoms" && document.getElementById("symptom-result").innerHTML == "") {
    setStep(1);
  }
  if (pageName == "doctors") {
    await loadDoctors();
    drawDoctors();
  }
  if (pageName == "appointments") {
    await drawAppointments();
  }
  if (pageName == "map") {
    drawMap();
  }
  if (pageName == "staff") {
    await drawStaff();
  }
}

// Shows one page. If it is not allowed, shows the home page instead.
async function showPage(pageName) {
  if (!canOpen(pageName)) {
    pageName = homePage();
  }
  currentPage = pageName;

  switchPageSection(pageName);
  drawMenu(pageName);
  window.scrollTo(0, 0);

  try {
    await drawPageContent(pageName);
  } catch (error) {
    showMessage(error.message, true);
  }
}

// Draws the open page again (used when the patient's area changes).
function refreshCurrentPage() {
  if (currentPage == "symptoms") {
    drawSymptomResult(true);
  }
  if (currentPage == "doctors") {
    drawDoctors();
  }
  if (currentPage == "map") {
    drawMap();
  }
}

// The numbers on the first page count up.
function drawLoginStats() {
  var freeSlots = 0;
  for (var i = 0; i < doctors.length; i++) {
    freeSlots += doctors[i].freeCount;
  }
  countUp(document.getElementById("stat-doctors"), doctors.length);
  countUp(document.getElementById("stat-hospitals"), countHospitalsWithDoctors());
  countUp(document.getElementById("stat-slots"), freeSlots);
}


// ---------- The top bar ----------

// The menu buttons at the top. The open page's button is highlighted.
function drawMenuButtons(activePage) {
  var menu = [];
  if (currentUser != null) {
    if (currentUser.role == "staff") {
      menu = STAFF_MENU;
    } else {
      menu = PATIENT_MENU;
    }
  }

  var html = "";
  for (var i = 0; i < menu.length; i++) {
    var pageName = menu[i][0];
    var label = menu[i][1];
    var buttonClass = "menu-button";
    if (pageName == activePage) {
      buttonClass = "menu-button active";
    }
    html += '<button class="' + buttonClass + '" onclick="showPage(\'' + pageName + '\')">' + label + '</button>';
  }
  document.getElementById("menu").innerHTML = html;
}

// The user's name and the logout button.
function drawUserArea() {
  var userText = "";
  var logoutDisplay = "none";
  if (currentUser != null) {
    logoutDisplay = "inline-block";
    userText = currentUser.name;
    if (currentUser.role != "staff") {
      userText = userText + " · " + currentUser.phone;
    }
  }
  document.getElementById("user-text").textContent = userText;
  setDisplay("logout-button", logoutDisplay);
}

// Draws the whole top bar.
function drawMenu(activePage) {
  drawMenuButtons(activePage);
  drawUserArea();
}


// ---------- Start ----------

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
