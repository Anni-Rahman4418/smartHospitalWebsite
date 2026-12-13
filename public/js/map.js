// ===================================================
// map.js
// A simple map of Dhaka (drawn with SVG), the hospital pins,
// and the list of hospitals. The nearest one comes first.
// ===================================================

// The map shows this area (longitude = left/right, latitude = up/down).
var MAP_WIDTH = 600;
var MAP_HEIGHT = 760;
var LEFT_LNG = 90.33;
var RIGHT_LNG = 90.48;
var TOP_LAT = 23.90;
var BOTTOM_LAT = 23.70;

// The point we measure distances from: { lat, lng, label } or null.
var startPoint = null;
var selectedHospitalId = null;


// ---------- The patient's area ----------

// Finds an area (sent by the server) by its name, e.g. "Mirpur".
function findArea(areaName) {
  for (var i = 0; i < meta.areas.length; i++) {
    if (meta.areas[i].name == areaName) { return meta.areas[i]; }
  }
  return null;
}

// Makes the <option> list of areas for a dropdown. "selectedName" is chosen.
function makeAreaOptions(selectedName) {
  var html = '<option value="">Choose your area</option>';
  for (var i = 0; i < meta.areas.length; i++) {
    var name = meta.areas[i].name;
    if (name == selectedName) { html += '<option selected>' + name + '</option>'; }
    else { html += '<option>' + name + '</option>'; }
  }
  return html;
}

// Uses the centre of an area as the point we measure distances from.
function setArea(areaName) {
  var area = findArea(areaName);
  if (area == null) { startPoint = null; return; }
  startPoint = { lat: area.lat, lng: area.lng, label: areaName, area: areaName };
}

// The name of the area we are using now ("" if it is a map point or GPS).
function currentAreaName() {
  if (startPoint != null && startPoint.area) { return startPoint.area; }
  return "";
}

// Runs when the patient changes "Your area" in a dropdown.
// We also remember the area in their account (in the database) for next time.
function changeArea(areaName) {
  setArea(areaName);
  refreshCurrentPage();

  // Save it in the patient's account on the server (no need to wait for the answer).
  if (currentUser != null && currentUser.role == "patient" && areaName != "") {
    currentUser.area = areaName;
    callApi("PATCH", "/accounts/area", { area: areaName }).catch(function () { });
  }
}

// The "Use my location" button next to the area dropdown.
function useLocationForDoctors() {
  getMyLocation(function (found) {
    if (found) { refreshCurrentPage(); }
    else { showMessage("Your location is not available here. Please choose your area from the list.", true); }
  });
}

// The "Your area" bar shown above the doctor lists.
// "selectId" must be different on each page (ids must be unique in HTML).
function makeLocationBar(selectId) {
  var html = '<div class="location-bar">';
  html += '<label for="' + selectId + '">Your area</label>';
  html += '<select id="' + selectId + '" onchange="changeArea(this.value)">' + makeAreaOptions(currentAreaName()) + '</select>';
  html += '<button type="button" class="button light" onclick="useLocationForDoctors()">Use my location</button>';
  html += '</div>';
  if (startPoint != null) {
    html += '<p class="small">Nearest doctors first, by straight-line distance from <b>' + startPoint.label + '</b>.</p>';
  } else {
    html += '<p class="small">Choose your area to see the nearest doctors first.</p>';
  }
  return html;
}


// Longitude -> x position on the map, latitude -> y position.
function lngToX(lng) {
  return (lng - LEFT_LNG) / (RIGHT_LNG - LEFT_LNG) * MAP_WIDTH;
}
function latToY(lat) {
  return (TOP_LAT - lat) / (TOP_LAT - BOTTOM_LAT) * MAP_HEIGHT;
}

// Turns a list of [lng, lat] points into an SVG line.
function makeLine(points, className) {
  var d = "";
  for (var i = 0; i < points.length; i++) {
    if (i == 0) { d += "M"; } else { d += " L"; }
    d += lngToX(points[i][0]) + "," + latToY(points[i][1]);
  }
  return '<path d="' + d + '" class="' + className + '"/>';
}

// Rivers, lakes and area names (approximate).
var RIVERS = [
  [[90.335, 23.90], [90.338, 23.87], [90.345, 23.84], [90.340, 23.81], [90.333, 23.78], [90.331, 23.74], [90.338, 23.715]],
  [[90.338, 23.715], [90.360, 23.712], [90.385, 23.708], [90.405, 23.703], [90.425, 23.701], [90.450, 23.70]],
  [[90.470, 23.90], [90.468, 23.86], [90.472, 23.82], [90.468, 23.78], [90.475, 23.74], [90.478, 23.705]]
];
var LAKES = [
  [[90.405, 23.802], [90.410, 23.796], [90.414, 23.790], [90.412, 23.783], [90.409, 23.778], [90.411, 23.772]],
  [[90.371, 23.752], [90.375, 23.748], [90.378, 23.742], [90.376, 23.738]],
  [[90.405, 23.768], [90.412, 23.764], [90.420, 23.760], [90.428, 23.757]]
];
var AREAS = [
  ["Uttara", 90.395, 23.885], ["Airport", 90.405, 23.850], ["Mirpur", 90.360, 23.822], ["Bashundhara", 90.440, 23.826],
  ["Gulshan", 90.425, 23.795], ["Tejgaon", 90.400, 23.770], ["Mohammadpur", 90.352, 23.762], ["Dhanmondi", 90.362, 23.740],
  ["Motijheel", 90.430, 23.735], ["Old Dhaka", 90.400, 23.716], ["Badda", 90.445, 23.780], ["Shyamoli", 90.352, 23.785]
];


// Draws the whole map.
function drawMap() {
  var svg = '<rect width="' + MAP_WIDTH + '" height="' + MAP_HEIGHT + '" class="map-land"/>';

  for (var r = 0; r < RIVERS.length; r++) { svg += makeLine(RIVERS[r], "map-river"); }
  for (var l = 0; l < LAKES.length; l++) { svg += makeLine(LAKES[l], "map-lake"); }
  for (var a = 0; a < AREAS.length; a++) {
    svg += '<text x="' + lngToX(AREAS[a][1]) + '" y="' + latToY(AREAS[a][2]) + '" class="map-area">' + AREAS[a][0] + '</text>';
  }

  // Dashed lines from the start point to every hospital.
  if (startPoint != null) {
    for (var h = 0; h < meta.hospitals.length; h++) {
      var hosp = meta.hospitals[h];
      svg += '<line x1="' + lngToX(startPoint.lng) + '" y1="' + latToY(startPoint.lat) +
             '" x2="' + lngToX(hosp.lng) + '" y2="' + latToY(hosp.lat) + '" class="map-dash"/>';
    }
  }

  // Hospital pins. Clicking a pin selects the hospital (and does not move the start point).
  // Names are only written where there is room, so close hospitals do not overlap.
  var labelPlaces = [];   // positions where a name is already written
  for (var i = 0; i < meta.hospitals.length; i++) {
    var hospital = meta.hospitals[i];
    var x = lngToX(hospital.lng);
    if (x < 0 || x > MAP_WIDTH) { continue; }   // outside the map
    var y = latToY(hospital.lat);
    var pinClass = "map-pin";
    if (hospital.id == selectedHospitalId) { pinClass = "map-pin selected"; }

    svg += '<g onclick="chooseHospital(\'' + hospital.id + '\'); event.stopPropagation();" style="cursor:pointer">';
    svg += '<circle cx="' + x + '" cy="' + y + '" r="15" class="' + pinClass + '"/>';
    svg += '<text x="' + x + '" y="' + (y + 5) + '" class="map-cross">+</text>';
    if (hospital.id == selectedHospitalId || hasRoomForLabel(labelPlaces, x, y)) {
      svg += '<text x="' + x + '" y="' + (y + 32) + '" class="map-label">' + safeText(hospital.short) + '</text>';
      labelPlaces.push([x, y]);
    }
    svg += '</g>';
  }

  // The blue dot for the start point.
  if (startPoint != null) {
    svg += '<circle cx="' + lngToX(startPoint.lng) + '" cy="' + latToY(startPoint.lat) + '" r="9" class="map-me"/>';
  }

  document.getElementById("map").innerHTML = svg;
  drawHospitalList();
}


// Is there room for a name at (x, y)? Not if another name is closer than 60 pixels.
function hasRoomForLabel(labelPlaces, x, y) {
  for (var i = 0; i < labelPlaces.length; i++) {
    var dx = labelPlaces[i][0] - x;
    var dy = labelPlaces[i][1] - y;
    if (Math.sqrt(dx * dx + dy * dy) < 60) { return false; }
  }
  return true;
}


// Draws the list of hospitals next to the map, nearest first.
function drawHospitalList() {
  var hospitals = meta.hospitals.slice();   // a copy, so we can sort it

  if (startPoint != null) {
    hospitals.sort(function (a, b) {
      var distanceA = distanceInKm(startPoint.lat, startPoint.lng, a.lat, a.lng);
      var distanceB = distanceInKm(startPoint.lat, startPoint.lng, b.lat, b.lng);
      return distanceA - distanceB;
    });
  }

  var html = '<p class="small">';
  if (startPoint != null) { html += 'Nearest to ' + startPoint.label + ':'; }
  else { html += 'Tap the map to sort hospitals by distance.'; }
  html += '</p>';

  for (var i = 0; i < hospitals.length; i++) {
    var hospital = hospitals[i];
    var boxClass = "box hospital-card";
    if (hospital.id == selectedHospitalId) { boxClass = "box hospital-card selected"; }

    // Link that opens Google Maps with directions to the hospital.
    var directions = "https://www.google.com/maps/dir/?api=1&destination=" + hospital.lat + "," + hospital.lng;

    html += '<div class="' + boxClass + '" onclick="chooseHospital(\'' + hospital.id + '\')">';
    html += '<b>' + safeText(hospital.name) + '</b>';
    if (startPoint != null) {
      html += '<span class="distance">' + showDistance(distanceInKm(startPoint.lat, startPoint.lng, hospital.lat, hospital.lng)) + '</span>';
    }
    html += '<div class="small">' + safeText(hospital.address) + '</div>';

    var doctorCount = countDoctors(hospital.id);
    if (doctorCount > 0) { html += '<div class="small">' + doctorCount + ' doctors in this demo</div>'; }
    else { html += '<div class="small">Doctors not listed in this demo – see the hospital\'s website</div>'; }

    html += '<div class="links">';
    html += '<a href="tel:' + hospital.phone.replace(/[^0-9+]/g, "") + '">Call ' + safeText(hospital.phone) + '</a>';
    html += '<a href="' + directions + '" target="_blank">Directions</a>';
    html += '<a href="' + hospital.website + '" target="_blank">Website</a>';
    if (currentUser != null && currentUser.role == "patient" && doctorCount > 0) {
      html += '<a href="#" onclick="showHospitalDoctors(\'' + hospital.id + '\'); return false;">See doctors</a>';
    }
    html += '</div></div>';
  }

  document.getElementById("hospital-list").innerHTML = html;
}


// Runs when the map is clicked: that point becomes the start point.
function mapClicked(event) {
  var map = document.getElementById("map");
  var box = map.getBoundingClientRect();

  // Where inside the map was the click, from 0 to 1?
  var xPart = (event.clientX - box.left) / box.width;
  var yPart = (event.clientY - box.top) / box.height;

  startPoint = {
    lng: LEFT_LNG + xPart * (RIGHT_LNG - LEFT_LNG),
    lat: TOP_LAT - yPart * (TOP_LAT - BOTTOM_LAT),
    label: "the point you tapped"
  };
  selectedHospitalId = null;
  drawMap();
}


function chooseHospital(hospitalId) {
  selectedHospitalId = hospitalId;
  drawMap();
}


// "See doctors" link: open the doctor list for that hospital.
function showHospitalDoctors(hospitalId) {
  document.getElementById("hospital-filter").value = hospitalId;
  document.getElementById("specialty-filter").value = "";
  document.getElementById("search-box").value = "";
  showPage("doctors");
}


// Asks the browser for the user's location.
// "whenDone" is called with true (found) or false (not available).
function getMyLocation(whenDone) {
  if (!navigator.geolocation) {
    whenDone(false);
    return;
  }
  try {
    navigator.geolocation.getCurrentPosition(
      function (position) {
        startPoint = { lat: position.coords.latitude, lng: position.coords.longitude, label: "your location" };
        whenDone(true);
      },
      function () {
        whenDone(false);
      },
      { timeout: 8000 }
    );
  } catch (error) {
    whenDone(false);
  }
}


// The "Use my location" button on the map.
function useMyLocation() {
  getMyLocation(function (found) {
    if (found) { drawMap(); }
    else { showMessage("Location is not available. Tap the map to choose your area instead.", true); }
  });
}
