// #dashboard - personalised for the logged-in user: their week, their latest workouts and records.
// Three requests: GET users/{me}/workouts, users/{me}/personal-records and users/{me}/stats.
const DashboardPage = {
  WEEKLY_GOAL: 4, // workouts per week; the progress bar uses the classes w-25 ... w-100
  workouts: [],
  records: [],

  init: function () {
    const user = Auth.getUser();
    $("#dashboard-first-name").text(user.full_name.split(" ")[0]);
    $("#dashboard-date").text(new Date().toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", year: "numeric" }));
    DashboardPage.load(user.id);
  },

  load: function (userId) {
    UserService.getWorkouts(userId, null, function (workouts) {
      DashboardPage.workouts = workouts;
      DashboardPage.renderWeek();
      DashboardPage.renderWorkouts(); // uses the records for the PR badge, when they have arrived
    });
    UserService.getPersonalRecords(userId, function (records) {
      DashboardPage.records = records;
      DashboardPage.renderRecords();
      DashboardPage.renderWorkouts();
    });
    UserService.getStats(userId, function (stats) {
      $("#dashboard-all-time").text(
        "All time: " + stats.total_workouts + " workouts · " + DashboardPage.formatMinutes(stats.total_minutes) + " · " + stats.total_calories + " kcal"
      );
    });
  },

  renderWeek: function () {
    const monday = Utils.weekStart();
    const thisWeek = DashboardPage.workouts.filter(function (w) { return w.workout_date >= monday; });
    const minutes = thisWeek.reduce(function (sum, w) { return sum + Number(w.duration_minutes || 0); }, 0);
    const calories = thisWeek.reduce(function (sum, w) { return sum + Number(w.calories || 0); }, 0);

    $("#stat-week-workouts").text(thisWeek.length);
    $("#stat-week-time").text(DashboardPage.formatMinutes(minutes));
    $("#stat-week-calories").text(calories + " kcal");

    // Weekly goal: progress bar and one letter per day (active = trained that day)
    const done = Math.min(thisWeek.length, DashboardPage.WEEKLY_GOAL);
    const percent = Math.round((done / DashboardPage.WEEKLY_GOAL) * 100);
    $("#goal-text").text(thisWeek.length + " of " + DashboardPage.WEEKLY_GOAL + " workouts");
    $("#goal-percent").text(percent + "%");
    $("#goal-progress").attr({ "aria-valuenow": percent, "aria-valuemin": 0, "aria-valuemax": 100 });
    $("#goal-bar").removeClass("w-25 w-50 w-75 w-100").addClass(percent > 0 ? "w-" + percent : "");

    const trainedDays = thisWeek.map(function (w) { return w.workout_date; });
    const names = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
    const start = new Date(monday + "T00:00:00");
    const html = names.map(function (name, i) {
      const day = new Date(start);
      day.setDate(start.getDate() + i);
      const date = day.getFullYear() + "-" + String(day.getMonth() + 1).padStart(2, "0") + "-" + String(day.getDate()).padStart(2, "0");
      const classes = "week-day" + (trainedDays.indexOf(date) !== -1 ? " active" : "") + (date === Utils.today() ? " today" : "");
      return '<span class="' + classes + '" title="' + name + '">' + name.charAt(0) + "</span>";
    });
    $("#goal-week").html(html.join(""));
  },

  renderWorkouts: function () {
    const recent = DashboardPage.workouts.slice(0, 5);
    if (recent.length === 0) {
      $("#dashboard-recent-workouts").html(
        '<div class="list-group-item py-4 text-center text-body-secondary">No workouts yet. <a href="#workout-log">Log your first one</a>.</div>'
      );
      return;
    }
    const recordDates = DashboardPage.records.map(function (r) { return r.achieved_date; });
    const html = recent.map(function (w) {
      const date = new Date(w.workout_date + "T00:00:00");
      const details = [w.exercise_count + (Number(w.exercise_count) === 1 ? " exercise" : " exercises")];
      if (w.calories !== null) details.push(w.calories + " kcal");
      return (
        '<a href="#workout-history" class="list-group-item list-group-item-action d-flex align-items-center gap-3 py-3">' +
        '<div class="date-badge"><span class="day">' + date.getDate() + '</span><span class="month">' +
        date.toLocaleDateString("en-GB", { month: "short" }) + "</span></div>" +
        '<div class="flex-grow-1 min-w-0"><div class="fw-semibold">' + Utils.escape(w.workout_type) + "</div>" +
        '<div class="small text-body-secondary text-truncate">' + details.join(" · ") + "</div></div>" +
        '<div class="text-end small text-body-secondary flex-shrink-0">' +
        (w.duration_minutes !== null ? '<div><i class="bi bi-stopwatch me-1"></i>' + w.duration_minutes + " min</div>" : "") +
        (recordDates.indexOf(w.workout_date) !== -1 ? '<span class="badge text-bg-danger"><i class="bi bi-trophy me-1"></i>PR</span>' : "") +
        "</div></a>"
      );
    });
    $("#dashboard-recent-workouts").html(html.join(""));
  },

  renderRecords: function () {
    const since = new Date();
    since.setDate(since.getDate() - 30);
    const sinceText = since.toISOString().substring(0, 10);
    $("#stat-month-records").text(DashboardPage.records.filter(function (r) { return r.achieved_date >= sinceText; }).length);

    const latest = DashboardPage.records.slice(0, 3);
    if (latest.length === 0) {
      $("#dashboard-records").html('<li class="list-group-item py-4 text-center text-body-secondary">No personal records yet.</li>');
      return;
    }
    $("#dashboard-records").html(
      latest.map(function (r) {
        return (
          '<li class="list-group-item d-flex justify-content-between align-items-center py-3">' +
          '<div><div class="fw-semibold">' + Utils.escape(r.exercise_name) + "</div>" +
          '<div class="small text-body-secondary">' + Utils.formatDate(r.achieved_date) + "</div></div>" +
          '<span class="badge rounded-pill text-bg-light fs-6">' + Utils.escape(Utils.recordText(r)) + "</span></li>"
        );
      }).join("")
    );
  },

  // 215 -> "3h 35m"
  formatMinutes: function (minutes) {
    const h = Math.floor(minutes / 60);
    return (h > 0 ? h + "h " : "") + (minutes % 60) + "m";
  },
};
