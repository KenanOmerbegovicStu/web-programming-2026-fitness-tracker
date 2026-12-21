// The JWT is kept in localStorage. The user is read from the token's payload.
// Reading is not verifying: anybody can change the payload in DevTools, but then the signature no longer matches
// and the backend answers 401. The frontend uses the role only to decide what to SHOW - the backend is the guard.
const Auth = {
  saveToken: function (token) {
    localStorage.setItem(Constants.TOKEN_KEY, token);
  },

  getToken: function () {
    return localStorage.getItem(Constants.TOKEN_KEY);
  },

  clear: function () {
    localStorage.removeItem(Constants.TOKEN_KEY);
  },

  // { id, email, full_name, role } from the payload, or null when there is no token or it has expired
  getUser: function () {
    const token = Auth.getToken();
    if (!token) {
      return null;
    }
    try {
      const base64 = token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
      // TextDecoder: names with letters like "č" are UTF-8 inside the token
      const json = new TextDecoder().decode(Uint8Array.from(atob(base64), function (c) { return c.charCodeAt(0); }));
      const payload = JSON.parse(json);
      if (payload.exp * 1000 < Date.now()) {
        Auth.clear();
        return null;
      }
      return payload.user;
    } catch (e) {
      Auth.clear();          // not a JWT at all
      return null;
    }
  },

  isLoggedIn: function () {
    return Auth.getUser() !== null;
  },

  isAdmin: function () {
    const user = Auth.getUser();
    return user !== null && user.role === Constants.ADMIN_ROLE;
  },

  logout: function () {
    Auth.clear();
    window.location.hash = "#login";
  },
};
