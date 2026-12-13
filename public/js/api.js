// ===================================================
// api.js
// This file sends requests to our server.
// ===================================================

var TOKEN_KEY = "smarthospital-token";

// Reads the login token saved in the browser, so you stay logged in after refresh.
// The try is needed because some browsers block localStorage in private mode.
function getToken() {
  try {
    return localStorage.getItem(TOKEN_KEY) || "";
  } catch (error) {
    return "";
  }
}

// Saves the login token. An empty token ("") removes it.
function saveToken(token) {
  try {
    if (token) {
      localStorage.setItem(TOKEN_KEY, token);
    } else {
      localStorage.removeItem(TOKEN_KEY);
    }
  } catch (error) {
    // The browser does not allow saving. The site still works until a refresh.
  }
}

// Prepares the request: the method, the token and the data we send.
function makeRequestOptions(method, body) {
  var options = {
    method: method,
    headers: { "Content-Type": "application/json" }
  };

  var token = getToken();
  if (token) {
    options.headers["Authorization"] = "Bearer " + token;
  }
  if (body) {
    options.body = JSON.stringify(body);
  }
  return options;
}

// Makes an error with the server's message, so the page can show it.
function makeApiError(status, data) {
  var message = "Something went wrong (error " + status + ").";
  if (data && data.error) {
    message = data.error;
  }
  var problem = new Error(message);
  problem.status = status;   // 409 means someone already took the slot
  return problem;
}

// Sends a request to the server and gives back the answer.
// Example: var data = await callApi("GET", "/doctors");
// If something is wrong, it throws an error with a message.
async function callApi(method, path, body) {
  var response;
  try {
    response = await fetch("/api" + path, makeRequestOptions(method, body));
  } catch (error) {
    throw new Error("Cannot reach the server. Please check your internet connection.");
  }

  var data = null;
  try {
    data = await response.json();
  } catch (error) {
    // The answer was not JSON, so data stays null.
  }

  if (!response.ok) {
    throw makeApiError(response.status, data);
  }
  return data;
}
