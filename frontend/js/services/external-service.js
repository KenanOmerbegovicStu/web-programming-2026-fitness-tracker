// The external API (wger) is never called from the browser: the backend calls it (WgerService.php).
const ExternalService = {
  searchExercises: function (text, onSuccess, onError) {
    RestClient.get("external/exercises", { search: text }, onSuccess, onError);
  },
};
