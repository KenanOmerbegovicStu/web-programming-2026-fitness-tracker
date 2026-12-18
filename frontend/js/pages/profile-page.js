// #profile - the logged-in user's own account: GET/PUT/DELETE auth/me and PUT auth/me/password.
// The role is never sent: the backend ignores it here (an admin changes roles in the admin panel).
const ProfilePage = {
  init: function () {
    Utils.formError("#profile-form-error", null);
    Utils.formError("#password-form-error", null);
    $("#password-form")[0].reset();

    $("#profile-form").off("submit").on("submit", function (event) {
      event.preventDefault();
      ProfilePage.saveProfile();
    });
    $("#password-form").off("submit").on("submit", function (event) {
      event.preventDefault();
      ProfilePage.changePassword();
    });
    $("#account-delete").off("click").on("click", function () {
      Utils.formError("#account-delete-error", null);
      Utils.showModal("#account-delete-modal");
    });
    $("#account-delete-confirm").off("click").on("click", ProfilePage.deleteAccount);

    AuthService.getMe(function (user) {
      ProfilePage.render(user);
      Utils.fillForm("#profile-form", user);
    });
    const id = Auth.getUser().id;
    UserService.getStats(id, function (stats) {
      $("#profile-workouts, #account-delete-workouts").text(stats.total_workouts);
      $("#profile-hours").text(Math.round(stats.total_minutes / 60));
    });
    UserService.getPersonalRecords(id, function (records) {
      $("#profile-records, #account-delete-records").text(records.length);
      // Favourite = the exercise with the most records
      const count = {};
      let favourite = null;
      records.forEach(function (r) {
        count[r.exercise_name] = (count[r.exercise_name] || 0) + 1;
        if (!favourite || count[r.exercise_name] > count[favourite]) favourite = r.exercise_name;
      });
      $("#profile-favourite").text(favourite || "–");
    });
  },

  render: function (user) {
    $("#profile-initials").text(Utils.initials(user.full_name));
    $("#profile-name").text(user.full_name);
    $("#profile-email-text").text(user.email);
    $("#profile-role").text(Utils.label(user.role));
    $("#profile-goal-text").text(user.fitness_goal ? Utils.label(user.fitness_goal) : "–");
    $("#profile-level-text").text(user.experience_level ? Utils.label(user.experience_level) : "–");
    $("#profile-since").text(Utils.formatDate(user.created_at.substring(0, 10)));
  },

  saveProfile: function () {
    const button = $("#profile-save");
    Utils.formError("#profile-form-error", null);
    Utils.busy(button, true);
    AuthService.updateMe(Utils.formData("#profile-form"), function (response) {
      Utils.busy(button, false);
      // The name and email are in the token, so the backend sends a new one
      Auth.saveToken(response.token);
      $(document).trigger("user-changed");
      ProfilePage.render(response.user);
      toastr.success("Profile saved.");
    }, function (message) {
      Utils.busy(button, false);
      Utils.formError("#profile-form-error", message); // e.g. "This email address is already registered."
    });
  },

  changePassword: function () {
    const data = Utils.formData("#password-form");
    Utils.formError("#password-form-error", null);
    if (data.new_password !== data.confirm_password) {
      Utils.formError("#password-form-error", "The new passwords do not match.");
      return;
    }
    delete data.confirm_password;
    const button = $("#password-save");
    Utils.busy(button, true);
    AuthService.changePassword(data, function () {
      Utils.busy(button, false);
      $("#password-form")[0].reset();
      toastr.success("Password changed.");
    }, function (message) {
      Utils.busy(button, false);
      Utils.formError("#password-form-error", message); // e.g. "The current password is not correct."
    });
  },

  deleteAccount: function () {
    const button = $("#account-delete-confirm");
    Utils.busy(button, true);
    AuthService.deleteMe(function () {
      Utils.busy(button, false);
      Utils.hideModal("#account-delete-modal");
      toastr.info("Your account was deleted.");
      Auth.logout();
    }, function (message) {
      Utils.busy(button, false);
      Utils.formError("#account-delete-error", message); // e.g. the last admin cannot delete their account
    });
  },
};
