// #workout-log - log a new workout, or edit one (opened from Workout History with WorkoutLogPage.edit(id)).
// The workout and all its exercises are sent in ONE request (POST or PUT workouts) and saved in one transaction.
const WorkoutLogPage = {
  editId: null, // set by WorkoutLogPage.edit() before the view opens; used for that one visit only
  currentId: null, // the workout being edited in this visit; null = a new workout
  exercises: [], // the exercise library: id, exercise_name, category_name, exercise_type
  rowCounter: 0, // gives every row unique ids for its labels

  // Called by other pages: open this view in edit mode
  edit: function (workoutId) {
    WorkoutLogPage.editId = workoutId;
    window.location.hash = "#workout-log";
  },

  init: function () {
    // The edit mode counts only for the visit it was asked for: the navbar link always opens an empty form
    WorkoutLogPage.currentId = WorkoutLogPage.editId;
    WorkoutLogPage.editId = null;
    const editing = WorkoutLogPage.currentId !== null;
    $("#workout-log-title").text(editing ? "Edit workout" : "Log workout");
    $("#workout-save-text").text(editing ? "Save changes" : "Save workout");
    Utils.formError("#workout-form-error", null);
    $("#workout-form")[0].reset();
    $("#exercise-rows").empty();
    $("#workout-date").attr("max", Utils.today());

    $("#add-exercise").off("click").on("click", function () {
      WorkoutLogPage.addRow(null);
    });
    // The rows are created later, so their events are caught on the container (delegated events)
    $("#exercise-rows")
      .off("click change input")
      .on("click", ".remove-exercise", function () {
        $(this).closest(".exercise-entry").remove();
        WorkoutLogPage.renumber();
      })
      .on("change", ".ex-exercise, .ex-measure", function () {
        WorkoutLogPage.showFields($(this).closest(".exercise-entry"));
      })
      .on("input", ".ex-sets", WorkoutLogPage.updateSummary);
    $("#workout-duration, #workout-calories").off("input").on("input", WorkoutLogPage.updateSummary);
    $("#workout-form").off("submit").on("submit", function (event) {
      event.preventDefault();
      WorkoutLogPage.save();
    });
    // The exercise library first: the rows need it for their select
    ExerciseService.getAll(function (exercises) {
      WorkoutLogPage.exercises = exercises;
      if (editing) {
        WorkoutLogPage.loadWorkout(WorkoutLogPage.currentId);
      } else {
        $("#workout-date").val(Utils.today());
        WorkoutLogPage.addRow(null);
      }
    });
  },

  loadWorkout: function (id) {
    WorkoutService.getById(id, function (workout) {
      Utils.fillForm("#workout-form", workout);
      WorkoutService.getExercises(id, function (rows) {
        rows.forEach(function (row) {
          WorkoutLogPage.addRow(row);
        });
        if (rows.length === 0) {
          WorkoutLogPage.addRow(null);
        }
      });
    });
  },

  // A new exercise row from the <template>; values = a saved workout exercise (edit mode) or null
  addRow: function (values) {
    const row = $($("#exercise-row-template").html());
    const n = ++WorkoutLogPage.rowCounter;
    row.find(".form-label").each(function () {
      const input = $(this).parent().find("select, input").first();
      input.attr("id", "exercise-" + n + "-" + input.attr("class").match(/ex-(\w+)/)[1]);
      $(this).attr("for", input.attr("id"));
    });
    row.find(".ex-exercise").html(WorkoutLogPage.exerciseOptions());

    if (values) {
      row.find(".ex-exercise").val(values.exercise_id);
      row.find(".ex-sets").val(values.sets);
      row.find(".ex-reps").val(values.reps);
      row.find(".ex-duration").val(values.duration_seconds);
      row.find(".ex-distance").val(values.distance_km === null ? "" : Utils.formatNumber(values.distance_km));
      row.find(".ex-weight").val(values.weight_kg === null ? "" : Utils.formatNumber(values.weight_kg));
      row.find(".ex-measure").val(values.exercise_type === "bodyweight" && values.reps === null ? "time" : "reps");
    }
    $("#exercise-rows").append(row);
    WorkoutLogPage.showFields(row);
    WorkoutLogPage.renumber();
  },

  // <optgroup> per category, built from the library
  exerciseOptions: function () {
    const groups = {};
    WorkoutLogPage.exercises.forEach(function (e) {
      (groups[e.category_name] = groups[e.category_name] || []).push(e);
    });
    let html = '<option value="">Choose an exercise...</option>';
    Object.keys(groups).sort().forEach(function (category) {
      html += '<optgroup label="' + Utils.escape(category) + '">';
      groups[category].forEach(function (e) {
        html += '<option value="' + e.id + '">' + Utils.escape(e.exercise_name) + "</option>";
      });
      html += "</optgroup>";
    });
    return html;
  },

  typeOf: function (exerciseId) {
    const exercise = WorkoutLogPage.exercises.find(function (e) { return String(e.id) === String(exerciseId); });
    return exercise ? exercise.exercise_type : null;
  },

  // Show only the fields that the exercise type uses
  showFields: function (row) {
    const type = WorkoutLogPage.typeOf(row.find(".ex-exercise").val());
    const byTime = row.find(".ex-measure").val() === "time";
    row.find(".ex-field[data-types]").each(function () {
      $(this).toggleClass("d-none", !type || $(this).data("types").split(" ").indexOf(type) === -1);
    });
    row.find(".ex-measure-field").toggleClass("d-none", type !== "bodyweight");
    if (type === "bodyweight") {
      row.find(".ex-reps-field").toggleClass("d-none", byTime);
      row.find(".ex-duration-field").toggleClass("d-none", !byTime);
    }
    row.find(".ex-weight-label").text(type === "weighted" ? "Weight" : "Added weight");
    WorkoutLogPage.updateSummary();
  },

  renumber: function () {
    $("#exercise-rows .exercise-entry").each(function (i) {
      $(this).find(".exercise-number").text(i + 1);
      $(this).find(".remove-exercise").attr("aria-label", "Remove exercise " + (i + 1));
    });
    WorkoutLogPage.updateSummary();
  },

  updateSummary: function () {
    const rows = $("#exercise-rows .exercise-entry");
    let sets = 0;
    rows.each(function () {
      if (!$(this).find(".ex-sets").closest(".ex-field").hasClass("d-none")) {
        sets += Number($(this).find(".ex-sets").val() || 0);
      }
    });
    const calories = $("#workout-calories").val();
    const duration = $("#workout-duration").val();
    $("#exercise-count-badge, #summary-exercises").text(rows.length);
    $("#summary-sets").text(sets);
    $("#summary-calories").text(calories ? calories + " kcal" : "–");
    $("#summary-duration").text(duration ? duration + " min" : "–");
  },

  // Only the VISIBLE fields of a row are sent; the backend checks the rules per type and saves unused columns as null
  readRows: function () {
    return $("#exercise-rows .exercise-entry").map(function () {
      const row = $(this);
      const value = function (selector) {
        const input = row.find(selector);
        return input.closest(".ex-field").hasClass("d-none") ? "" : input.val();
      };
      return {
        exercise_id: row.find(".ex-exercise").val(),
        sets: value(".ex-sets"),
        reps: value(".ex-reps"),
        duration_seconds: value(".ex-duration"),
        distance_km: value(".ex-distance"),
        weight_kg: value(".ex-weight"),
      };
    }).get();
  },

  save: function () {
    const workout = Utils.formData("#workout-form");
    workout.exercises = WorkoutLogPage.readRows();
    if (workout.exercises.length === 0) {
      Utils.formError("#workout-form-error", "Add at least one exercise.");
      return;
    }
    const button = $("#workout-save");
    Utils.busy(button, true);
    const done = function () {
      Utils.busy(button, false);
      toastr.success(WorkoutLogPage.currentId ? "Workout updated." : "Workout saved.");
      window.location.hash = "#workout-history";
    };
    const failed = function (message) {
      Utils.busy(button, false);
      Utils.formError("#workout-form-error", message); // e.g. "Exercise 2: Squat is a weighted exercise: ..."
      window.scrollTo(0, 0);
    };
    if (WorkoutLogPage.currentId) {
      WorkoutService.update(WorkoutLogPage.currentId, workout, done, failed);
    } else {
      WorkoutService.create(workout, done, failed);
    }
  },
};
