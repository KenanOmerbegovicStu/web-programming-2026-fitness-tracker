// Requests of /users. getAll ... remove are admin-only in the backend;
// the /users/{id}/... data may be read by the user themselves (their own id) and by admins.
const UserService = {
  getAll: function (onSuccess, onError) {
    RestClient.get("users", onSuccess, onError);
  },
  create: function (user, onSuccess, onError) {
    RestClient.post("users", user, onSuccess, onError);
  },
  update: function (id, user, onSuccess, onError) {
    RestClient.put("users/" + id, user, onSuccess, onError);
  },
  remove: function (id, onSuccess, onError) {
    RestClient.delete("users/" + id, onSuccess, onError);
  },
  // params: { limit: 5 } or { from: "2026-10-01", to: "2026-10-31" } or nothing
  getWorkouts: function (id, params, onSuccess, onError) {
    RestClient.get("users/" + id + "/workouts", params, onSuccess, onError);
  },
  getStats: function (id, onSuccess, onError) {
    RestClient.get("users/" + id + "/stats", onSuccess, onError);
  },
  getProgress: function (id, exerciseId, onSuccess, onError) {
    RestClient.get("users/" + id + "/progress", { exercise_id: exerciseId }, onSuccess, onError);
  },
  getPersonalRecords: function (id, onSuccess, onError) {
    RestClient.get("users/" + id + "/personal-records", onSuccess, onError);
  },
};
