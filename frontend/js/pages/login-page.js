// #login - the first request of the application: POST auth/login, keep the token, open the dashboard.
const LoginPage = {
  init: function () {
    Utils.formError("#login-error", null);
    $("#login-form").off("submit").on("submit", function (event) {
      event.preventDefault(); // no page reload - otherwise the password would land in the URL
      LoginPage.login(Utils.formData("#login-form"));
    });
  },

  login: function (credentials) {
    const button = $("#login-form [type=submit]");
    Utils.busy(button, true);
    AuthService.login(
      credentials,
      function (response) {
        Utils.busy(button, false);
        Auth.saveToken(response.token);
        $("#login-form")[0].reset();
        toastr.success("Welcome back, " + response.user.full_name + "!");
        window.location.hash = "#dashboard";
      },
      function (message) {
        Utils.busy(button, false);
        Utils.formError("#login-error", message); // "Invalid email or password." from the backend
      }
    );
  },
};
