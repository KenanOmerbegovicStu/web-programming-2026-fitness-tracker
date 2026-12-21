// The ONLY place in the frontend that calls $.ajax. It adds the base URL, sends and expects JSON,
// puts the token into every request and reacts to the status codes:
//   401 -> the token is removed and the login page opens (except for a wrong login itself)
//   403 -> "You do not have permission ..." (hiding a button is not security - the backend decides)
//   0   -> the backend cannot be reached
//   other errors (400, 404, 503, 500) -> onError(message) of the caller, or a toast with the backend's message
const RestClient = {
  request: function (method, url, data, onSuccess, onError) {
    $.ajax({
      url: Constants.API_BASE_URL + url,
      type: method,
      contentType: "application/json", // the body is JSON ...
      dataType: "json", // ... and so is the answer
      data: data ? JSON.stringify(data) : undefined, // without stringify the backend would get email=...&password=...
      beforeSend: function (xhr) {
        const token = Auth.getToken();
        if (token) {
          xhr.setRequestHeader("Authorization", "Bearer " + token);
        }
      },
      success: function (response) {
        if (onSuccess) {
          onSuccess(response);
        }
      },
      error: function (xhr) {
        RestClient.handleError(xhr, url, onError);
      },
    });
  },

  handleError: function (xhr, url, onError) {
    const message = (xhr.responseJSON && xhr.responseJSON.error) || "Something went wrong. Please try again.";

    if (xhr.status === 401 && url !== "auth/login") {
      Auth.clear();
      toastr.warning(message === "Missing authentication token." ? "Please log in." : message);
      window.location.hash = "#login";
      return;
    }
    if (xhr.status === 403) {
      toastr.error(message || "You do not have permission to do this.");
      return;
    }
    if (xhr.status === 0) {
      toastr.error("Cannot reach the server. Is the backend running?");
      return;
    }
    if (onError) {
      onError(message, xhr.status);
    } else {
      toastr.error(message);
    }
  },

  // GET with query parameters: RestClient.get("workouts", { user_id: 2 }, ...)
  get: function (url, params, onSuccess, onError) {
    if (typeof params === "function") {
      // RestClient.get(url, onSuccess, onError) without parameters
      onError = onSuccess;
      onSuccess = params;
      params = null;
    }
    const query = params ? $.param(params) : "";
    RestClient.request("GET", url + (query ? "?" + query : ""), null, onSuccess, onError);
  },

  post: function (url, data, onSuccess, onError) {
    RestClient.request("POST", url, data, onSuccess, onError);
  },

  put: function (url, data, onSuccess, onError) {
    RestClient.request("PUT", url, data, onSuccess, onError);
  },

  delete: function (url, onSuccess, onError) {
    RestClient.request("DELETE", url, null, onSuccess, onError);
  },
};
