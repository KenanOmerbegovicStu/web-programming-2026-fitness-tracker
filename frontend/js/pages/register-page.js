// #register - POST auth/register answers like login (user + token), so the new user is logged in right away.
const RegisterPage = {
  init: function () {
    Utils.formError("#register-error", null);
    $("#register-form").off("submit").on("submit", function (event) {
      event.preventDefault();
      RegisterPage.register(Utils.formData("#register-form"));
    });
  },

  register: function (user) {
    if (user.password !== user.confirm_password) {
      Utils.formError("#register-error", "The passwords do not match.");
      return;
    }
    delete user.confirm_password; // only the form needs it
    const button = $("#register-form [type=submit]");
    Utils.busy(button, true);
    AuthService.register(
      user,
      function (response) {
        Utils.busy(button, false);
        Auth.saveToken(response.token);
        $("#register-form")[0].reset();
        toastr.success("Welcome to FitnessTracker, " + response.user.full_name + "!");
        window.location.hash = "#dashboard";
      },
      function (message) {
        Utils.busy(button, false);
        Utils.formError("#register-error", message); // e.g. "An account with this email already exists."
      }
    );
  },
};
