// #progress - statistics, a Chart.js chart of one exercise (GET users/{id}/progress) and the
// personal records of the logged-in user (CRUD on personal-records; the backend keeps the owner from the token).
const ProgressPage = {
  exercises: [],
  records: [],
  chart: null,
  editId: null, // the record in the modal; null = a new record
  deleteId: null,

  // What the chart shows per exercise type: the first field of the list that has data
  METRICS: {
    weighted: [{ field: "weight_kg", label: "Heaviest set (kg)" }],
    bodyweight: [{ field: "reps", label: "Most reps" }, { field: "duration_seconds", label: "Longest hold (s)" }],
    cardio: [{ field: "distance_km", label: "Distance (km)" }, { field: "duration_seconds", label: "Time (s)" }],
  },

  init: function () {
    $("#record-add").off("click").on("click", function () { ProgressPage.openRecord(null); });
    $("#progress-exercise").off("change").on("change", function () { ProgressPage.loadChart($(this).val()); });
    $("#records-table").off("click")
      .on("click", ".btn-edit", function () { ProgressPage.openRecord($(this).data("id")); })
      .on("click", ".btn-delete", function () { ProgressPage.openDelete($(this).data("id")); });
    $("#record-exercise, #record-measure").off("change").on("change", ProgressPage.showFields);
    $("#record-form").off("submit").on("submit", function (event) {
      event.preventDefault();
      ProgressPage.saveRecord();
    });
    $("#record-delete-confirm").off("click").on("click", ProgressPage.removeRecord);
    $("#record-date").attr("max", Utils.today());

    const user = Auth.getUser();
    UserService.getStats(user.id, function (stats) {
      $("#progress-total").text(stats.total_workouts);
      $("#progress-average").text(stats.total_workouts > 0 ? Math.round(stats.total_minutes / stats.total_workouts) + " min" : "–");
    });
    UserService.getWorkouts(user.id, null, ProgressPage.renderWorkoutStats);
    ExerciseService.getAll(function (exercises) {
      ProgressPage.exercises = exercises;
      ProgressPage.fillExerciseSelects();
      ProgressPage.loadRecords(true);
    });
  },

  // Workouts this month, the streak and the list by type, all from the user's workout list
  renderWorkoutStats: function (workouts) {
    const month = Utils.today().substring(0, 7);
    $("#progress-month").text(workouts.filter(function (w) { return w.workout_date.indexOf(month) === 0; }).length);

    // Streak: weeks in a row (Monday to Sunday) with at least one workout. The current week may still be empty.
    const weeks = {};
    workouts.forEach(function (w) { weeks[ProgressPage.mondayOf(w.workout_date)] = true; });
    const monday = new Date(Utils.weekStart() + "T00:00:00");
    if (!weeks[ProgressPage.key(monday)]) monday.setDate(monday.getDate() - 7);
    let streak = 0;
    while (weeks[ProgressPage.key(monday)]) {
      streak++;
      monday.setDate(monday.getDate() - 7);
    }
    $("#progress-streak").text(streak + (streak === 1 ? " week" : " weeks"));

    const byType = {};
    workouts.forEach(function (w) { byType[w.workout_type] = (byType[w.workout_type] || 0) + 1; });
    const types = Object.keys(byType).sort(function (a, b) { return byType[b] - byType[a]; });
    $("#progress-types").html(types.length === 0
      ? '<li class="list-group-item text-body-secondary">No workouts yet.</li>'
      : types.map(function (t) {
        return '<li class="list-group-item d-flex justify-content-between align-items-center">' + Utils.escape(t) +
          ' <span class="badge rounded-pill text-bg-primary">' + byType[t] + "</span></li>";
      }).join(""));
  },

  mondayOf: function (date) {
    const d = new Date(date + "T00:00:00");
    d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
    return ProgressPage.key(d);
  },

  key: function (d) {
    return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
  },

  fillExerciseSelects: function () {
    const groups = {};
    ProgressPage.exercises.forEach(function (e) {
      (groups[e.category_name] = groups[e.category_name] || []).push(e);
    });
    let html = "";
    Object.keys(groups).sort().forEach(function (category) {
      html += '<optgroup label="' + Utils.escape(category) + '">' + groups[category].map(function (e) {
        return '<option value="' + e.id + '">' + Utils.escape(e.exercise_name) + "</option>";
      }).join("") + "</optgroup>";
    });
    $("#progress-exercise").html(html);
    $("#record-exercise").html('<option value="">Choose an exercise...</option>' + html);
  },

  findExercise: function (id) {
    return ProgressPage.exercises.find(function (e) { return Number(e.id) === Number(id); });
  },

  // ---------- Chart ----------
  loadChart: function (exerciseId) {
    UserService.getProgress(Auth.getUser().id, exerciseId, function (points) {
      ProgressPage.renderChart(ProgressPage.findExercise(exerciseId), points);
    });
  },

  renderChart: function (exercise, points) {
    const metric = ProgressPage.METRICS[exercise.exercise_type].find(function (m) {
      return points.some(function (p) { return p[m.field] !== null; });
    });
    if (ProgressPage.chart) {
      ProgressPage.chart.destroy();
      ProgressPage.chart = null;
    }
    $("#progress-chart").closest(".chart-box").toggleClass("d-none", !metric);
    $("#progress-chart-empty").toggleClass("d-none", !!metric);
    if (!metric) {
      $("#progress-chart-summary").text("");
      return;
    }
    const used = points.filter(function (p) { return p[metric.field] !== null; });
    const values = used.map(function (p) { return Number(p[metric.field]); });
    ProgressPage.chart = new Chart(document.getElementById("progress-chart"), {
      type: "line",
      data: {
        labels: used.map(function (p) { return Utils.formatDate(p.workout_date); }),
        datasets: [{ label: metric.label, data: values, borderColor: "#4f46e5", backgroundColor: "rgba(79, 70, 229, 0.12)", fill: true, tension: 0.3, pointRadius: 4 }],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: { legend: { display: false } },
        scales: { y: { beginAtZero: false, title: { display: true, text: metric.label } } },
      },
    });
    const first = values[0];
    const last = values[values.length - 1];
    $("#progress-chart-summary").text(
      exercise.exercise_name + ": " + Utils.formatNumber(first) + " → " + Utils.formatNumber(last) + " (" + metric.label.toLowerCase() + ") in " +
      used.length + (used.length === 1 ? " workout" : " workouts") + " since " + Utils.formatDate(used[0].workout_date) + "."
    );
  },

  // ---------- Personal records ----------
  loadRecords: function (chooseChartExercise) {
    PersonalRecordService.getAll(null, function (records) {
      ProgressPage.records = records;
      ProgressPage.renderRecords();
      if (chooseChartExercise) {
        // Start the chart with the exercise of the newest record
        const start = records.length ? records[0].exercise_id : (ProgressPage.exercises[0] || {}).id;
        if (start) {
          $("#progress-exercise").val(start);
          ProgressPage.loadChart(start);
        }
      }
    });
  },

  renderRecords: function () {
    // The list is newest first, so the first record of each exercise is its current record
    const seen = {};
    const rows = ProgressPage.records.map(function (r) {
      const current = !seen[r.exercise_id];
      seen[r.exercise_id] = true;
      return $.extend({ is_current: current }, r);
    });
    $("#records-count").text(rows.length);
    Utils.datatable("#records-table", [
      { data: "exercise_name", className: "fw-semibold",
        render: function (d, kind, r) { return Utils.escape(d) + (r.is_current && kind === "display" ? ' <span class="badge text-bg-danger ms-1">Current</span>' : ""); } },
      { data: null, className: "text-nowrap", orderable: false, render: function (r) { return Utils.escape(Utils.recordText(r)); } },
      { data: "achieved_date", className: "text-nowrap",
        render: function (d, kind) { return kind === "display" ? Utils.formatDate(d) : d; } },
      { data: "notes", className: "text-body-secondary small", orderable: false, render: function (d) { return Utils.escape(d || ""); } },
      { data: "id", className: "text-end text-nowrap", orderable: false, searchable: false,
        render: function (id) {
          return '<button type="button" class="btn btn-sm btn-light btn-edit" data-id="' + id + '" aria-label="Edit record"><i class="bi bi-pencil"></i></button> ' +
            '<button type="button" class="btn btn-sm btn-light text-danger btn-delete" data-id="' + id + '" aria-label="Delete record"><i class="bi bi-trash"></i></button>';
        } },
    ], rows, {
      order: [[2, "desc"]],
      language: { emptyTable: "No personal records yet. Add your first one!" },
    });
  },

  findRecord: function (id) {
    return ProgressPage.records.find(function (r) { return Number(r.id) === Number(id); });
  },

  openRecord: function (id) {
    ProgressPage.editId = id;
    const form = $("#record-form");
    form[0].reset();
    Utils.formError("#record-form-error", null);
    $("#record-modal-title").text(id ? "Edit personal record" : "Add personal record");
    if (id) {
      const r = ProgressPage.findRecord(id);
      Utils.fillForm("#record-form", r);
      $("#record-weight").val(r.max_weight_kg === null ? "" : Utils.formatNumber(r.max_weight_kg));
      $("#record-distance").val(r.distance_km === null ? "" : Utils.formatNumber(r.distance_km));
      $("#record-measure").val(r.exercise_type === "bodyweight" && r.reps_achieved === null ? "time" : "reps");
    } else {
      $("#record-date").val(Utils.today());
    }
    ProgressPage.showFields();
    Utils.showModal("#record-modal");
  },

  // Show only the fields of the chosen exercise's type
  showFields: function () {
    const exercise = ProgressPage.findExercise($("#record-exercise").val());
    const type = exercise ? exercise.exercise_type : null;
    const byTime = $("#record-measure").val() === "time";
    $(".record-field").each(function () {
      $(this).toggleClass("d-none", !type || $(this).data("types").split(" ").indexOf(type) === -1);
    });
    if (type === "bodyweight") {
      $(".record-reps").toggleClass("d-none", byTime);
      $(".record-duration").toggleClass("d-none", !byTime);
    }
    $("#record-weight-label").text(type === "weighted" ? "Max weight" : "Added weight");
  },

  saveRecord: function () {
    const record = Utils.formData("#record-form");
    // Hidden fields are sent empty, so a changed type or measure leaves no old value behind
    $("#record-form .record-field.d-none").find("input[name]").each(function () {
      record[this.name] = "";
    });
    const button = $("#record-save");
    Utils.busy(button, true);
    const done = function () {
      Utils.busy(button, false);
      Utils.hideModal("#record-modal");
      toastr.success(ProgressPage.editId ? "Record updated." : "New personal record saved!");
      ProgressPage.loadRecords(false);
    };
    const failed = function (message) {
      Utils.busy(button, false);
      Utils.formError("#record-form-error", message); // e.g. "This is not better than your current record (...)"
    };
    if (ProgressPage.editId) {
      PersonalRecordService.update(ProgressPage.editId, record, done, failed);
    } else {
      PersonalRecordService.create(record, done, failed);
    }
  },

  openDelete: function (id) {
    const r = ProgressPage.findRecord(id);
    ProgressPage.deleteId = id;
    $("#record-delete-name").text(r.exercise_name + ": " + Utils.recordText(r));
    Utils.showModal("#record-delete-modal");
  },

  removeRecord: function () {
    const button = $("#record-delete-confirm");
    Utils.busy(button, true);
    PersonalRecordService.remove(ProgressPage.deleteId, function () {
      Utils.busy(button, false);
      Utils.hideModal("#record-delete-modal");
      toastr.success("Record deleted.");
      ProgressPage.loadRecords(false);
    }, function (message) {
      Utils.busy(button, false);
      toastr.error(message);
    });
  },
};
