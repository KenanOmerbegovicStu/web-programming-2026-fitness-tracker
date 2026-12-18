// #exercise-library - our own library (GET exercises, exercise-categories, the user's records) and
// "Discover": the wger API through our backend (GET external/exercises). Admins can import a wger exercise.
const ExerciseLibraryPage = {
  exercises: [],
  categories: [],
  records: [],
  results: [], // the last wger search

  // What the user logs for each exercise type (shown in the detail modal)
  FIELDS: {
    weighted: "Sets, reps and the weight in kg.",
    bodyweight: "Sets and either reps or the time of a hold; optional added weight (vest, plates).",
    cardio: "Time and distance; optional added weight (vest, backpack).",
  },

  init: function () {
    $("#library-search").off("input").on("input", ExerciseLibraryPage.render);
    $("#library-category, #library-muscle").off("change").on("change", ExerciseLibraryPage.render);
    $("#library-groups").off("click").on("click", ".btn-details", function () {
      ExerciseLibraryPage.openDetails($(this).data("id"));
    });
    $("#discover-form").off("submit").on("submit", function (event) {
      event.preventDefault();
      ExerciseLibraryPage.discover($("#discover-search").val().trim());
    });
    $("#discover-results").off("click").on("click", ".btn-import", function () {
      ExerciseLibraryPage.openImport($(this).data("index"));
    });
    $("#import-form").off("submit").on("submit", function (event) {
      event.preventDefault();
      ExerciseLibraryPage.importExercise(Utils.formData("#import-form"));
    });
    ExerciseLibraryPage.load();
  },

  load: function () {
    ExerciseCategoryService.getAll(function (categories) {
      ExerciseLibraryPage.categories = categories;
      ExerciseService.getAll(function (exercises) {
        ExerciseLibraryPage.exercises = exercises;
        ExerciseLibraryPage.fillFilters();
        ExerciseLibraryPage.render();
      });
    });
    PersonalRecordService.getAll(null, function (records) {
      ExerciseLibraryPage.records = records; // the backend returns only the user's own records
    });
  },

  fillFilters: function () {
    const keepCategory = $("#library-category").val();
    const keepMuscle = $("#library-muscle").val();
    $("#library-category").html(
      '<option value="">All categories</option>' +
      ExerciseLibraryPage.categories.map(function (c) {
        return '<option value="' + c.id + '">' + Utils.escape(c.category_name) + "</option>";
      }).join("")
    );
    const muscles = [];
    ExerciseLibraryPage.exercises.forEach(function (e) {
      if (e.muscle_group && muscles.indexOf(e.muscle_group) === -1) muscles.push(e.muscle_group);
    });
    $("#library-muscle").html(
      '<option value="">All muscle groups</option>' +
      muscles.sort().map(function (m) { return '<option value="' + Utils.escape(m) + '">' + Utils.escape(Utils.label(m)) + "</option>"; }).join("")
    );
    $("#library-category").val(keepCategory || "");
    $("#library-muscle").val(muscles.indexOf(keepMuscle) !== -1 ? keepMuscle : "");
    $("#library-summary").text(ExerciseLibraryPage.exercises.length + " exercises in " + ExerciseLibraryPage.categories.length + " categories.");
  },

  render: function () {
    const text = $("#library-search").val().trim().toLowerCase();
    const categoryId = $("#library-category").val();
    const muscle = $("#library-muscle").val();
    const filtered = ExerciseLibraryPage.exercises.filter(function (e) {
      const matchesText = !text || e.exercise_name.toLowerCase().indexOf(text) !== -1 ||
        (e.muscle_group || "").toLowerCase().replace(/_/g, " ").indexOf(text) !== -1;
      return matchesText && (!categoryId || String(e.category_id) === categoryId) && (!muscle || e.muscle_group === muscle);
    });

    let html = "";
    ExerciseLibraryPage.categories.forEach(function (c) {
      if (categoryId && String(c.id) !== categoryId) return;
      const items = filtered.filter(function (e) { return String(e.category_id) === String(c.id); });
      if (items.length === 0 && (text || muscle)) return; // hide empty groups while filtering
      html += '<div class="d-flex align-items-center gap-2 mb-3"><h2 class="h5 mb-0">' + Utils.escape(c.category_name) + "</h2>" +
        '<span class="badge rounded-pill text-bg-light">' + items.length + "</span>" +
        '<span class="small text-body-secondary">' + Utils.label(c.exercise_type) + "</span></div>";
      if (items.length === 0) {
        html += '<div class="card mb-4"><div class="card-body text-center text-body-secondary py-4">' +
          '<i class="bi bi-inbox fs-3 d-block mb-2"></i>No exercises in this category yet.</div></div>';
        return;
      }
      html += '<div class="row g-3 mb-4">' + items.map(ExerciseLibraryPage.card).join("") + "</div>";
    });
    $("#library-groups").html(html || '<div class="card"><div class="card-body text-center text-body-secondary py-4">No exercises match the filters.</div></div>');
  },

  card: function (e) {
    return '<div class="col-12 col-sm-6 col-lg-4"><div class="card exercise-card h-100"><div class="card-body d-flex flex-column">' +
      '<div class="d-flex justify-content-between align-items-start gap-2 mb-2">' +
      '<h3 class="h6 fw-semibold mb-0">' + Utils.escape(e.exercise_name) + "</h3>" +
      (e.muscle_group ? '<span class="badge bg-primary-subtle text-primary-emphasis">' + Utils.escape(Utils.label(e.muscle_group)) + "</span>" : "") +
      "</div>" +
      '<p class="small text-body-secondary flex-grow-1">' + Utils.escape(e.description || "") + "</p>" +
      '<button type="button" class="btn btn-sm btn-light align-self-start btn-details" data-id="' + e.id + '">Details</button>' +
      "</div></div></div>";
  },

  openDetails: function (id) {
    const e = ExerciseLibraryPage.exercises.find(function (x) { return Number(x.id) === Number(id); });
    $("#exercise-detail-title").text(e.exercise_name);
    $("#exercise-detail-badges").html(
      '<span class="badge text-bg-light">' + Utils.escape(e.category_name) + "</span>" +
      (e.muscle_group ? '<span class="badge bg-primary-subtle text-primary-emphasis">' + Utils.escape(Utils.label(e.muscle_group)) + "</span>" : "")
    );
    $("#exercise-detail-description").text(e.description || "No description yet.");
    $("#exercise-detail-fields").text(ExerciseLibraryPage.FIELDS[e.exercise_type] || "");
    // The records are newest first: the first one of this exercise is the current record
    const record = ExerciseLibraryPage.records.find(function (r) { return Number(r.exercise_id) === Number(id); });
    $("#exercise-detail-record").html(record
      ? "Your record: <strong>" + Utils.escape(Utils.recordText(record)) + "</strong> (" + Utils.formatDate(record.achieved_date) + ")"
      : "No personal record for this exercise yet.");
    Utils.showModal("#exercise-detail-modal");
  },

  // ---------- Discover: the external API ----------
  discover: function (text) {
    Utils.formError("#discover-error", null);
    const button = $("#discover-submit");
    Utils.busy(button, true);
    $("#discover-results").html('<div class="col-12 text-body-secondary">Searching wger...</div>');
    ExternalService.searchExercises(text, function (response) {
      Utils.busy(button, false);
      ExerciseLibraryPage.results = response.results;
      ExerciseLibraryPage.renderResults(response);
    }, function (message) {
      // 400 (too short) or 503 (wger not reachable): a friendly message, the rest of the app keeps working
      Utils.busy(button, false);
      $("#discover-results").empty();
      $("#discover-header").addClass("d-none");
      Utils.formError("#discover-error", message);
    });
  },

  renderResults: function (response) {
    $("#discover-header").removeClass("d-none");
    $("#discover-count").text(
      response.total + " result" + (response.total === 1 ? "" : "s") + " for “" + response.search + "”" +
      (response.total > response.results.length ? " (showing " + response.results.length + ")" : "")
    );
    if (response.results.length === 0) {
      $("#discover-results").html('<div class="col-12 text-body-secondary">Nothing found. Try another word, e.g. "press" or "curl".</div>');
      return;
    }
    $("#discover-results").html(response.results.map(function (r, index) {
      const list = function (items) { return items.length ? Utils.escape(items.join(", ")) : "–"; };
      return '<div class="col-12 col-md-6 col-lg-4"><div class="card exercise-card h-100">' +
        (r.image ? '<img src="' + Utils.escape(r.image) + '" class="card-img-top discover-image" alt="' + Utils.escape(r.name) + '" loading="lazy">' : "") +
        '<div class="card-body d-flex flex-column">' +
        '<div class="d-flex justify-content-between align-items-start gap-2 mb-2"><h3 class="h6 fw-semibold mb-0">' + Utils.escape(r.name) + "</h3>" +
        (r.in_library
          ? '<span class="badge text-bg-success"><i class="bi bi-check2 me-1"></i>In library</span>'
          : '<span class="badge text-bg-dark"><i class="bi bi-globe2 me-1"></i>wger</span>') +
        "</div>" +
        '<dl class="small mb-3"><dt class="d-inline">Category:</dt> <dd class="d-inline text-body-secondary">' + Utils.escape(r.category || "–") + "</dd><br>" +
        '<dt class="d-inline">Muscles:</dt> <dd class="d-inline text-body-secondary">' + list(r.muscles) + "</dd><br>" +
        '<dt class="d-inline">Equipment:</dt> <dd class="d-inline text-body-secondary">' + list(r.equipment) + "</dd></dl>" +
        '<p class="small text-body-secondary flex-grow-1">' + Utils.escape(r.description || "") + "</p>" +
        '<div class="d-flex flex-wrap gap-2">' +
        '<a href="https://wger.de/en/exercise/' + Number(r.wger_id) + '/view/" target="_blank" rel="noopener" class="btn btn-sm btn-light">View on wger <i class="bi bi-box-arrow-up-right ms-1"></i></a>' +
        (r.in_library ? "" : '<button type="button" class="btn btn-sm btn-outline-primary admin-only btn-import" data-index="' + index + '"><i class="bi bi-download me-1"></i>Import</button>') +
        "</div></div></div></div>";
    }).join(""));
  },

  // Admins: copy a wger exercise into our library (POST exercises)
  openImport: function (index) {
    const r = ExerciseLibraryPage.results[index];
    Utils.formError("#import-form-error", null);
    $("#import-category").html(ExerciseLibraryPage.categories.map(function (c) {
      return '<option value="' + c.id + '">' + Utils.escape(c.category_name) + " (" + Utils.label(c.exercise_type) + ")</option>";
    }).join(""));
    $("#import-name").val(r.name);
    $("#import-muscle").val(r.category ? r.category.toLowerCase() : "");
    $("#import-description").val(r.description || "");
    Utils.showModal("#import-modal");
  },

  importExercise: function (exercise) {
    const button = $("#import-save");
    Utils.busy(button, true);
    ExerciseService.create(exercise, function (created) {
      Utils.busy(button, false);
      Utils.hideModal("#import-modal");
      toastr.success(created.exercise_name + " was added to the library.");
      ExerciseLibraryPage.load();
      ExerciseLibraryPage.discover($("#discover-search").val().trim()); // the result now shows "In library"
    }, function (message) {
      Utils.busy(button, false);
      Utils.formError("#import-form-error", message); // e.g. "An exercise named 'Squats' already exists."
    });
  },
};
