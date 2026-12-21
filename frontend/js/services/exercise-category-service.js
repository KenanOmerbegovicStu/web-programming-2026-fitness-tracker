// Requests of /exercise-categories. Reading: every logged-in user; changing: admins only (backend).
const ExerciseCategoryService = {
  getAll: function (onSuccess, onError) {
    RestClient.get("exercise-categories", onSuccess, onError);
  },
  create: function (category, onSuccess, onError) {
    RestClient.post("exercise-categories", category, onSuccess, onError);
  },
  update: function (id, category, onSuccess, onError) {
    RestClient.put("exercise-categories/" + id, category, onSuccess, onError);
  },
  remove: function (id, onSuccess, onError) {
    RestClient.delete("exercise-categories/" + id, onSuccess, onError);
  },
};
