// Requests of /auth: register, login and the logged-in user's own account. Knows URLs, not the page.
const AuthService = {
  login: function (credentials, onSuccess, onError) {
    RestClient.post("auth/login", credentials, onSuccess, onError);
  },
  register: function (user, onSuccess, onError) {
    RestClient.post("auth/register", user, onSuccess, onError);
  },
  getMe: function (onSuccess, onError) {
    RestClient.get("auth/me", onSuccess, onError);
  },
  updateMe: function (profile, onSuccess, onError) {
    RestClient.put("auth/me", profile, onSuccess, onError);
  },
  changePassword: function (passwords, onSuccess, onError) {
    RestClient.put("auth/me/password", passwords, onSuccess, onError);
  },
  deleteMe: function (onSuccess, onError) {
    RestClient.delete("auth/me", onSuccess, onError);
  },
};
