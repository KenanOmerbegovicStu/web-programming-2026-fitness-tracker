// Requests of /exercises. Reading: every logged-in user; changing: admins only (backend).
const ExerciseService = {
  getAll: function (onSuccess, onError) {
    RestClient.get("exercises", onSuccess, onError);
  },
  getById: function (id, onSuccess, onError) {
    RestClient.get("exercises/" + id, onSuccess, onError);
  },
  create: function (exercise, onSuccess, onError) {
    RestClient.post("exercises", exercise, onSuccess, onError);
  },
  update: function (id, exercise, onSuccess, onError) {
    RestClient.put("exercises/" + id, exercise, onSuccess, onError);
  },
  remove: function (id, onSuccess, onError) {
    RestClient.delete("exercises/" + id, onSuccess, onError);
  },
};
