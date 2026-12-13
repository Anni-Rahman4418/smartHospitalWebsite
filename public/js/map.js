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
    if (meta.areas[i].name == areaName) {
      return meta.areas[i];
    }
  }
  return null;
}

// Makes the <option> list of areas for a dropdown. "selectedName" is chosen.
function makeAreaOptions(selectedName) {
  var html = '<option value="">Choose your area</option>';
  for (var i = 0; i < meta.areas.length; i++) {
    var name = meta.areas[i].name;
    if (name == selectedName) {
      html += '<option selected>' + name + '</option>';
    } else {
      html += '<option>' + name + '</option>';
    }
  }
  return html;
}

// Uses the centre of an area as the point we measure distances from.
function setArea(areaName) {
  var area = findArea(areaName);
  if (area == null) {
    startPoint = null;
    return;
  }
  startPoint = { lat: area.lat, lng: area.lng, label: areaName, area: areaName };
}

// The name of the area we are using now ("" if it is a map point or GPS).
function currentAreaName() {
  if (startPoint != null && startPoint.area) {
    return startPoint.area;
  }
  return "";
}

// Remembers the area in the patient's account (in the database) for next time.
async function saveArea(areaName) {
  try {
    await callApi("PATCH", "/accounts/area", { area: areaName });
  } catch (error) {
    // Not important: the area still works on this page.
  }
}

// Runs when the patient changes "Your area" in a dropdown.
function changeArea(areaName) {
  setArea(areaName);
  refreshCurrentPage();

  if (currentUser != null && currentUser.role == "patient" && areaName != "") {
    currentUser.area = areaName;
    saveArea(areaName);   // no "await": the page does not need to wait for the answer
  }
}

// Draws the page again if the location was found, otherwise explains what to do.
function afterLocationForDoctors(found) {
  if (found) {
    refreshCurrentPage();
  } else {
    showMessage("Your location is not available here. Please choose your area from the list.", true);
  }
}

// The "Use my location" button next to the area dropdown.
function useLocationForDoctors() {
  getMyLocation(afterLocationForDoctors);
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


// ---------- Distances ----------

// Distance in km from the start point to a place that has lat and lng.
function distanceFromStart(place) {
  return distanceInKm(startPoint.lat, startPoint.lng, place.lat, place.lng);
}

// For sort(): puts the nearer hospital first.
function compareHospitalsByDistance(a, b) {
  return distanceFromStart(a) - distanceFromStart(b);
}


// ---------- Drawing the map ----------

// Turns a longitude into an x position on the map.
function lngToX(lng) {
  return (lng - LEFT_LNG) / (RIGHT_LNG - LEFT_LNG) * MAP_WIDTH;
}

// Turns a latitude into a y position. y grows downwards, so we start from the top.
function latToY(lat) {
  return (TOP_LAT - lat) / (TOP_LAT - BOTTOM_LAT) * MAP_HEIGHT;
}

// Turns a list of [lng, lat] points into an SVG line.
// In SVG, "M" means move to the first point and "L" means draw a line to the next.
function makeLine(points, className) {
  var d = "";
  for (var i = 0; i < points.length; i++) {
    if (i == 0) {
      d += "M";
    } else {
      d += " L";
    }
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

// The land, the rivers, the lakes and the area names.
function makeMapBackground() {
  var svg = '<rect width="' + MAP_WIDTH + '" height="' + MAP_HEIGHT + '" class="map-land"/>';
  for (var r = 0; r < RIVERS.length; r++) {
    svg += makeLine(RIVERS[r], "map-river");
  }
  for (var l = 0; l < LAKES.length; l++) {
    svg += makeLine(LAKES[l], "map-lake");
  }
  for (var a = 0; a < AREAS.length; a++) {
    var name = AREAS[a][0];
    var x = lngToX(AREAS[a][1]);
    var y = latToY(AREAS[a][2]);
    svg += '<text x="' + x + '" y="' + y + '" class="map-area">' + name + '</text>';
  }
  return svg;
}

// Dashed lines from the start point to every hospital.
function makeDashedLines() {
  var svg = "";
  for (var i = 0; i < meta.hospitals.length; i++) {
    var hospital = meta.hospitals[i];
    svg += '<line x1="' + lngToX(startPoint.lng) + '" y1="' + latToY(startPoint.lat) +
           '" x2="' + lngToX(hospital.lng) + '" y2="' + latToY(hospital.lat) + '" class="map-dash"/>';
  }
  return svg;
}

// Is there room for a name at (x, y)? Not if another name is closer than 60 pixels.
function hasRoomForLabel(labelPlaces, x, y) {
  for (var i = 0; i < labelPlaces.length; i++) {
    var dx = labelPlaces[i][0] - x;
    var dy = labelPlaces[i][1] - y;
    if (Math.sqrt(dx * dx + dy * dy) < 60) {
      return false;
    }
  }
  return true;
}

// One hospital pin. Clicking it selects the hospital.
// stopPropagation stops the click from also counting as a click on the map.
function makePin(hospital, x, y, showName) {
  var pinClass = "map-pin";
  if (hospital.id == selectedHospitalId) {
    pinClass = "map-pin selected";
  }

  var svg = '<g onclick="chooseHospital(\'' + hospital.id + '\'); event.stopPropagation();" style="cursor:pointer">';
  svg += '<circle cx="' + x + '" cy="' + y + '" r="15" class="' + pinClass + '"/>';
  svg += '<text x="' + x + '" y="' + (y + 5) + '" class="map-cross">+</text>';
  if (showName) {
    svg += '<text x="' + x + '" y="' + (y + 32) + '" class="map-label">' + safeText(hospital.short) + '</text>';
  }
  svg += '</g>';
  return svg;
}

// All the hospital pins.
// Names are only written where there is room, so close hospitals do not overlap.
function makePins() {
  var svg = "";
  var labelPlaces = [];   // positions where a name is already written
  for (var i = 0; i < meta.hospitals.length; i++) {
    var hospital = meta.hospitals[i];
    var x = lngToX(hospital.lng);
    if (x < 0 || x > MAP_WIDTH) {
      continue;   // outside the map
    }
    var y = latToY(hospital.lat);

    // The selected hospital always shows its name.
    var showName = hospital.id == selectedHospitalId || hasRoomForLabel(labelPlaces, x, y);
    if (showName) {
      labelPlaces.push([x, y]);
    }
    svg += makePin(hospital, x, y, showName);
  }
  return svg;
}

// Draws the whole map, and then the hospital list.
function drawMap() {
  var svg = makeMapBackground();
  if (startPoint != null) {
    svg += makeDashedLines();
  }
  svg += makePins();

  // The blue dot for the start point.
  if (startPoint != null) {
    svg += '<circle cx="' + lngToX(startPoint.lng) + '" cy="' + latToY(startPoint.lat) + '" r="9" class="map-me"/>';
  }

  document.getElementById("map").innerHTML = svg;
  drawHospitalList();
}


// ---------- The hospital list ----------

// The hospitals, nearest first if we know the start point.
// We sort a copy, so the original list does not change.
function getSortedHospitals() {
  var hospitals = [];
  for (var i = 0; i < meta.hospitals.length; i++) {
    hospitals.push(meta.hospitals[i]);
  }
  if (startPoint != null) {
    hospitals.sort(compareHospitalsByDistance);
  }
  return hospitals;
}

// The links on a hospital card: call, directions, website, see doctors.
function makeHospitalLinks(hospital, doctorCount) {
  // Link that opens Google Maps with directions to the hospital.
  var directions = "https://www.google.com/maps/dir/?api=1&destination=" + hospital.lat + "," + hospital.lng;
  // A phone link may only contain digits and "+". The pattern removes everything else.
  var phoneNumber = hospital.phone.replace(/[^0-9+]/g, "");

  var html = '<div class="links">';
  html += '<a href="tel:' + phoneNumber + '">Call ' + safeText(hospital.phone) + '</a>';
  html += '<a href="' + directions + '" target="_blank">Directions</a>';
  html += '<a href="' + hospital.website + '" target="_blank">Website</a>';
  if (currentUser != null && currentUser.role == "patient" && doctorCount > 0) {
    html += '<a href="#" onclick="showHospitalDoctors(\'' + hospital.id + '\'); return false;">See doctors</a>';
  }
  html += '</div>';
  return html;
}

// One hospital in the list.
function makeHospitalCard(hospital) {
  var boxClass = "box hospital-card";
  if (hospital.id == selectedHospitalId) {
    boxClass = "box hospital-card selected";
  }

  var html = '<div class="' + boxClass + '" onclick="chooseHospital(\'' + hospital.id + '\')">';
  html += '<b>' + safeText(hospital.name) + '</b>';
  if (startPoint != null) {
    html += '<span class="distance">' + showDistance(distanceFromStart(hospital)) + '</span>';
  }
  html += '<div class="small">' + safeText(hospital.address) + '</div>';

  var doctorCount = countDoctors(hospital.id);
  if (doctorCount > 0) {
    html += '<div class="small">' + doctorCount + ' doctors in this demo</div>';
  } else {
    html += '<div class="small">Doctors not listed in this demo – see the hospital\'s website</div>';
  }

  html += makeHospitalLinks(hospital, doctorCount);
  html += '</div>';
  return html;
}

// Draws the list of hospitals next to the map, nearest first.
function drawHospitalList() {
  var html = '<p class="small">';
  if (startPoint != null) {
    html += 'Nearest to ' + startPoint.label + ':';
  } else {
    html += 'Tap the map to sort hospitals by distance.';
  }
  html += '</p>';

  var hospitals = getSortedHospitals();
  for (var i = 0; i < hospitals.length; i++) {
    html += makeHospitalCard(hospitals[i]);
  }
  document.getElementById("hospital-list").innerHTML = html;
}


// ---------- Clicks ----------

// Runs when the map is clicked: that point becomes the start point.
function mapClicked(event) {
  var box = document.getElementById("map").getBoundingClientRect();

  // Where inside the map was the click, from 0 to 1?
  var xPart = (event.clientX - box.left) / box.width;
  var yPart = (event.clientY - box.top) / box.height;

  // The opposite of lngToX and latToY: from a position back to longitude and latitude.
  startPoint = {
    lng: LEFT_LNG + xPart * (RIGHT_LNG - LEFT_LNG),
    lat: TOP_LAT - yPart * (TOP_LAT - BOTTOM_LAT),
    label: "the point you tapped"
  };
  selectedHospitalId = null;
  drawMap();
}

// Highlights one hospital on the map and in the list.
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


// ---------- The user's location ----------

// Asks the browser for the user's location.
// "whenDone" is called with true (found) or false (not available).
function getMyLocation(whenDone) {
  // The browser calls this if it found the location.
  function locationFound(position) {
    startPoint = { lat: position.coords.latitude, lng: position.coords.longitude, label: "your location" };
    whenDone(true);
  }

  // The browser calls this if it could not, or the person said no.
  function locationFailed() {
    whenDone(false);
  }

  if (!navigator.geolocation) {
    whenDone(false);
    return;
  }
  try {
    // timeout: give up after 8 seconds.
    navigator.geolocation.getCurrentPosition(locationFound, locationFailed, { timeout: 8000 });
  } catch (error) {
    whenDone(false);
  }
}

// Draws the map again if the location was found, otherwise explains what to do.
function afterLocationForMap(found) {
  if (found) {
    drawMap();
  } else {
    showMessage("Location is not available. Tap the map to choose your area instead.", true);
  }
}

// The "Use my location" button on the map.
function useMyLocation() {
  getMyLocation(afterLocationForMap);
}
