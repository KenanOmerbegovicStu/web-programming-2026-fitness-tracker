$(document).ready(function () {
  // Toast messages (toastr): bottom right, a few seconds
  toastr.options = { positionClass: "toast-bottom-right", timeOut: 3500, preventDuplicates: true };

  var app = $.spapp({
    defaultView: "dashboard",
    templateDir: "./views/",
    pageNotFound: "error_404",
  });

  // Every view is registered ONCE here: view id -> page object (js/pages/<view>-page.js).
  // spapp calls onReady every time the view is shown, so init() loads fresh data on every visit.
  var PAGES = {
    login: LoginPage,
    register: RegisterPage,
    dashboard: DashboardPage,
    "workout-log": WorkoutLogPage,
    "workout-history": WorkoutHistoryPage,
    "exercise-library": ExerciseLibraryPage,
    progress: ProgressPage,
    profile: ProfilePage,
    "admin-panel": AdminPanelPage,
  };
  var VIEWS = ["login", "register", "dashboard", "workout-log", "workout-history", "exercise-library", "progress", "profile", "admin-panel"];

  // Views without a token (and without the main navigation)
  var PUBLIC_VIEWS = ["login", "register"];
  // Views only admins may open (the backend answers 403 anyway - this is only what the UI shows)
  var ADMIN_VIEWS = ["admin-panel"];

  // May the current user open this view? If not, send them where they belong.
  function canOpen(view) {
    var loggedIn = Auth.isLoggedIn();
    if (PUBLIC_VIEWS.indexOf(view) !== -1) {
      if (loggedIn) {
        window.location.hash = "#dashboard"; // already logged in
        return false;
      }
      return true;
    }
    if (!loggedIn) {
      window.location.hash = "#login";
      return false;
    }
    if (ADMIN_VIEWS.indexOf(view) !== -1 && !Auth.isAdmin()) {
      toastr.error("You do not have permission to open this page.");
      window.location.hash = "#dashboard";
      return false;
    }
    return true;
  }

  VIEWS.forEach(function (view) {
    app.route({
      view: view,
      load: view + ".html",
      onReady: function () {
        if (canOpen(view) && PAGES[view]) {
          PAGES[view].init();
        }
      },
    });
  });

  // The logged-in user in the navbar, and role-admin / role-user on <body>: CSS hides .admin-only for users
  function updateUser() {
    var user = Auth.getUser();
    $("body")
      .toggleClass("role-admin", user !== null && user.role === Constants.ADMIN_ROLE)
      .toggleClass("role-user", user !== null && user.role !== Constants.ADMIN_ROLE);
    $("#nav-user-name").text(user ? user.full_name : "");
    $("#nav-user-initials").text(user ? Utils.initials(user.full_name) : "");
  }

  // A page that changes the logged-in user (Profile: new name, new token) triggers this event
  $(document).on("user-changed", updateUser);

  function updateLayout() {
    var currentView = window.location.hash.slice(1) || "dashboard";

    $("body").toggleClass("auth-layout", PUBLIC_VIEWS.indexOf(currentView) !== -1);
    updateUser();

    $("#mainNav .nav-link").removeClass("active").removeAttr("aria-current");
    $('#mainNav .nav-link[href="#' + currentView + '"]').addClass("active").attr("aria-current", "page");

    // A link inside a modal can switch the view; close the modal so its backdrop does not stay.
    $(".modal.show").each(function () {
      bootstrap.Modal.getOrCreateInstance(this).hide();
    });

    window.scrollTo(0, 0);
  }

  // Close the collapsed mobile menu after a link is chosen.
  $("#mainNav").on("click", "a.nav-link, a.dropdown-item", function () {
    var menu = bootstrap.Collapse.getInstance(document.getElementById("mainNav"));
    if (menu) {
      menu.hide();
    }
  });

  $("#logout-link").on("click", function (event) {
    event.preventDefault();
    Auth.logout();
    toastr.info("You have been logged out.");
  });

  // updateLayout runs before spapp's own hashchange handler, so the navbar and role class are set first
  $(window).on("hashchange", updateLayout);
  updateLayout();
  app.run();
});
