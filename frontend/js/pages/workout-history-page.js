// #workout-history - the logged-in user's workouts (GET workouts: the backend returns only their own).
// The filters work on the loaded data, so changing them sends no request. View, edit and delete per row.
const WorkoutHistoryPage = {
  workouts: [],
  table: null,
  selected: null, // the workout of the open detail / delete modal

  init: function () {
    $("#history-search").val("");
    $("#history-search").off("input").on("input", function () {
      if (WorkoutHistoryPage.table) {
        WorkoutHistoryPage.table.search($(this).val()).draw();
      }
    });
    $("#history-type, #history-month").off("change").on("change", WorkoutHistoryPage.render);

    // The buttons are created by DataTables later, so the click is caught on the table (delegated event)
    $("#workouts-table").off("click")
      .on("click", ".btn-view", function () { WorkoutHistoryPage.openDetails($(this).data("id")); })
      .on("click", ".btn-edit", function () { WorkoutLogPage.edit($(this).data("id")); })
      .on("click", ".btn-delete", function () { WorkoutHistoryPage.openDelete($(this).data("id")); });
    $("#workout-detail-edit").off("click").on("click", function () {
      Utils.hideModal("#workout-detail-modal");
      WorkoutLogPage.edit(WorkoutHistoryPage.selected.id);
    });
    $("#workout-delete-confirm").off("click").on("click", WorkoutHistoryPage.remove);

    WorkoutHistoryPage.load();
  },

  load: function () {
    WorkoutService.getAll(null, function (workouts) {
      WorkoutHistoryPage.workouts = workouts;
      WorkoutHistoryPage.fillFilters();
      WorkoutHistoryPage.render();
    });
  },

  // The type and month filters offer only what the user has logged
  fillFilters: function () {
    const keepType = $("#history-type").val();
    const keepMonth = $("#history-month").val();
    const types = [];
    const months = [];
    WorkoutHistoryPage.workouts.forEach(function (w) {
      if (types.indexOf(w.workout_type) === -1) types.push(w.workout_type);
      const month = w.workout_date.substring(0, 7);
      if (months.indexOf(month) === -1) months.push(month);
    });
    $("#history-type").html(
      '<option value="">All types</option>' +
      types.sort().map(function (t) { return '<option value="' + Utils.escape(t) + '">' + Utils.escape(t) + "</option>"; }).join("")
    );
    $("#history-month").html(
      '<option value="">All time</option>' +
      months.sort().reverse().map(function (m) {
        const label = new Date(m + "-01T00:00:00").toLocaleDateString("en-GB", { month: "long", year: "numeric" });
        return '<option value="' + m + '">' + label + "</option>";
      }).join("")
    );
    $("#history-type").val(types.indexOf(keepType) !== -1 ? keepType : "");
    $("#history-month").val(months.indexOf(keepMonth) !== -1 ? keepMonth : "");
  },

  render: function () {
    const type = $("#history-type").val();
    const month = $("#history-month").val();
    const rows = WorkoutHistoryPage.workouts.filter(function (w) {
      return (!type || w.workout_type === type) && (!month || w.workout_date.indexOf(month) === 0);
    });
    WorkoutHistoryPage.table = Utils.datatable("#workouts-table", WorkoutHistoryPage.columns(), rows, {
      order: [[0, "desc"]],
      layout: { topStart: null, topEnd: null, bottomStart: "info", bottomEnd: "paging" },
      language: { emptyTable: "No workouts yet. Log your first one!", zeroRecords: "No workouts match the filters." },
    });
    WorkoutHistoryPage.table.search($("#history-search").val()).draw();
  },

  columns: function () {
    return [
      { data: "workout_date", className: "text-nowrap fw-semibold",
        render: function (d, kind) { return kind === "display" ? Utils.formatDate(d) : d; } },
      { data: "workout_type",
        render: function (d) { return '<span class="badge rounded-pill bg-primary-subtle text-primary-emphasis">' + Utils.escape(d) + "</span>"; } },
      { data: "duration_minutes", className: "text-nowrap",
        render: function (d, kind) { return kind === "display" ? (d === null ? "–" : d + " min") : Number(d || 0); } },
      { data: "exercise_count", className: "text-nowrap",
        render: function (d, kind) { return kind === "display" ? d + ' <span class="text-body-secondary small">exercises</span>' : Number(d); } },
      { data: "calories", className: "text-nowrap",
        render: function (d, kind) { return kind === "display" ? (d === null ? "–" : d + " kcal") : Number(d || 0); } },
      { data: "notes", className: "text-body-secondary small", orderable: false,
        render: function (d) { return Utils.escape(d || ""); } },
      { data: "id", className: "text-end text-nowrap", orderable: false, searchable: false,
        render: function (id) {
          return '<button type="button" class="btn btn-sm btn-light btn-view" data-id="' + id + '" aria-label="View workout"><i class="bi bi-eye"></i></button> ' +
            '<button type="button" class="btn btn-sm btn-light btn-edit" data-id="' + id + '" aria-label="Edit workout"><i class="bi bi-pencil"></i></button> ' +
            '<button type="button" class="btn btn-sm btn-light text-danger btn-delete" data-id="' + id + '" aria-label="Delete workout"><i class="bi bi-trash"></i></button>';
        } },
    ];
  },

  find: function (id) {
    return WorkoutHistoryPage.workouts.find(function (w) { return Number(w.id) === Number(id); });
  },

  openDetails: function (id) {
    const workout = WorkoutHistoryPage.find(id);
    WorkoutHistoryPage.selected = workout;
    $("#workout-detail-title").text(workout.workout_type);
    $("#workout-detail-subtitle").text(WorkoutHistoryPage.subtitle(workout));
    $("#workout-detail-body").html('<p class="text-body-secondary">Loading...</p>');
    Utils.showModal("#workout-detail-modal");
    WorkoutService.getExercises(id, function (exercises) {
      $("#workout-detail-body").html(WorkoutHistoryPage.detailHtml(workout, exercises));
    });
  },

  // "Friday, 23 October 2026 · 70 min · 500 kcal"
  subtitle: function (workout) {
    const parts = [new Date(workout.workout_date + "T00:00:00").toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", year: "numeric" })];
    if (workout.duration_minutes !== null) parts.push(workout.duration_minutes + " min");
    if (workout.calories !== null) parts.push(workout.calories + " kcal");
    return parts.join(" · ");
  },

  // The exercises of a workout as a table, and its notes. Also used by the admin panel.
  detailHtml: function (workout, exercises) {
    let html = '<div class="table-responsive"><table class="table align-middle"><thead><tr>' +
      '<th scope="col">Exercise</th><th scope="col">Type</th><th scope="col">Performed</th></tr></thead><tbody>';
    if (exercises.length === 0) {
      html += '<tr><td colspan="3" class="text-body-secondary">No exercises logged.</td></tr>';
    }
    exercises.forEach(function (e) {
      html += '<tr><td class="fw-semibold">' + Utils.escape(e.exercise_name) + "</td>" +
        '<td><span class="badge text-bg-light">' + Utils.label(e.exercise_type) + "</span></td>" +
        '<td class="text-nowrap">' + Utils.escape(Utils.setText(e)) + "</td></tr>";
    });
    html += "</tbody></table></div>";
    if (workout.notes) {
      html += '<h3 class="h6">Notes</h3><p class="text-body-secondary mb-0">' + Utils.escape(workout.notes) + "</p>";
    }
    return html;
  },

  openDelete: function (id) {
    const workout = WorkoutHistoryPage.find(id);
    WorkoutHistoryPage.selected = workout;
    $("#workout-delete-name").text(workout.workout_type + " (" + Utils.formatDate(workout.workout_date) + ")");
    Utils.showModal("#workout-delete-modal");
  },

  remove: function () {
    const button = $("#workout-delete-confirm");
    Utils.busy(button, true);
    WorkoutService.remove(WorkoutHistoryPage.selected.id, function () {
      Utils.busy(button, false);
      Utils.hideModal("#workout-delete-modal");
      toastr.success("Workout deleted.");
      WorkoutHistoryPage.load(); // load again after every change
    }, function (message) {
      Utils.busy(button, false);
      toastr.error(message);
    });
  },
};
