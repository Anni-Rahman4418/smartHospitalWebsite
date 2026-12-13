// ===================================================
// api.js
// This file sends requests to our server.
// ===================================================

var TOKEN_KEY = "smarthospital-token";

// We save the login token in the browser, so you stay logged in after refresh.
function getToken() {
  try {
    return localStorage.getItem(TOKEN_KEY) || "";
  } catch (error) {
    return "";
  }
}

function saveToken(token) {
  try {
    if (token) { localStorage.setItem(TOKEN_KEY, token); }
    else { localStorage.removeItem(TOKEN_KEY); }
  } catch (error) { }
}


// Sends a request to the server and gives back the answer.
// Example: var data = await callApi("GET", "/doctors");
// If something is wrong, it throws an error with a message.
async function callApi(method, path, body) {
  var options = {
    method: method,
    headers: { "Content-Type": "application/json" }
  };

  var token = getToken();
  if (token) { options.headers["Authorization"] = "Bearer " + token; }
  if (body) { options.body = JSON.stringify(body); }

  var response;
  try {
    response = await fetch("/api" + path, options);
  } catch (error) {
    throw new Error("Cannot reach the server. Please check your internet connection.");
  }

  var data = null;
  try { data = await response.json(); } catch (error) { }

  if (!response.ok) {
    var message = "Something went wrong (error " + response.status + ").";
    if (data && data.error) { message = data.error; }
    var problem = new Error(message);
    problem.status = response.status;   // 409 means someone already took the slot
    throw problem;
  }
  return data;
}
