// Requests of /workouts. A user gets only their own workouts, an admin all of them (the backend decides).
// A workout is saved together with its exercises: { ..., exercises: [{ exercise_id, sets, reps, ... }] }
const WorkoutService = {
  // params: { user_id: 2 } (admins only) or nothing
  getAll: function (params, onSuccess, onError) {
    RestClient.get("workouts", params, onSuccess, onError);
  },
  getById: function (id, onSuccess, onError) {
    RestClient.get("workouts/" + id, onSuccess, onError);
  },
  getExercises: function (id, onSuccess, onError) {
    RestClient.get("workouts/" + id + "/exercises", onSuccess, onError);
  },
  create: function (workout, onSuccess, onError) {
    RestClient.post("workouts", workout, onSuccess, onError);
  },
  update: function (id, workout, onSuccess, onError) {
    RestClient.put("workouts/" + id, workout, onSuccess, onError);
  },
  remove: function (id, onSuccess, onError) {
    RestClient.delete("workouts/" + id, onSuccess, onError);
  },
};
