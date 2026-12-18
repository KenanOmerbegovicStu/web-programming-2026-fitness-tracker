// #admin-panel - admins only (app.js keeps users out; the backend answers 403 anyway).
// Users, exercises and categories: full CRUD. Workouts and personal records of all users: view and delete,
// with a user filter (GET workouts?user_id= / personal-records?user_id=: the same URL gives an admin any user's data).
const AdminPanelPage = {
  users: [],
  exercises: [],
  categories: [],
  workouts: [], // the Workouts tab (maybe filtered by user)
  allWorkouts: [], // all workouts: the overview number and the workouts per user
  records: [],
  editId: null, // the user / exercise / category in the open modal; null = a new one
  toDelete: null, // { kind, id }

  // What the shared delete modal calls for each kind of row, and what it loads again afterwards
  DELETE: {
    user: function (id, ok, fail) { UserService.remove(id, ok, fail); },
    exercise: function (id, ok, fail) { ExerciseService.remove(id, ok, fail); },
    category: function (id, ok, fail) { ExerciseCategoryService.remove(id, ok, fail); },
    workout: function (id, ok, fail) { WorkoutService.remove(id, ok, fail); },
    record: function (id, ok, fail) { PersonalRecordService.remove(id, ok, fail); },
  },

  TABLE_LAYOUT: { topStart: null, topEnd: null, bottomStart: "info", bottomEnd: "paging" },

  init: function () {
    // One search box per tab, each searching its own DataTable
    $(".admin-search-input").val("").off("input").on("input", function () {
      $($(this).data("table")).DataTable().search($(this).val()).draw();
    });
    $("#admin-workouts-user").off("change").on("change", AdminPanelPage.loadWorkouts);
    $("#admin-records-user").off("change").on("change", AdminPanelPage.loadRecords);

    $("#admin-user-add").off("click").on("click", function () { AdminPanelPage.openUser(null); });
    $("#admin-exercise-add").off("click").on("click", function () { AdminPanelPage.openExercise(null); });
    $("#admin-category-add").off("click").on("click", function () { AdminPanelPage.openCategory(null); });

    // Row buttons are created by DataTables, so the clicks are caught on the tables (delegated events)
    $("#admin-users-table").off("click")
      .on("click", ".btn-edit", function () { AdminPanelPage.openUser($(this).data("id")); })
      .on("click", ".btn-delete", function () { AdminPanelPage.openDelete("user", $(this).data("id")); });
    $("#admin-exercises-table").off("click")
      .on("click", ".btn-edit", function () { AdminPanelPage.openExercise($(this).data("id")); })
      .on("click", ".btn-delete", function () { AdminPanelPage.openDelete("exercise", $(this).data("id")); });
    $("#admin-categories-table").off("click")
      .on("click", ".btn-edit", function () { AdminPanelPage.openCategory($(this).data("id")); })
      .on("click", ".btn-delete", function () { AdminPanelPage.openDelete("category", $(this).data("id")); });
    $("#admin-workouts-table").off("click")
      .on("click", ".btn-view", function () { AdminPanelPage.openWorkout($(this).data("id")); })
      .on("click", ".btn-delete", function () { AdminPanelPage.openDelete("workout", $(this).data("id")); });
    $("#admin-records-table").off("click")
      .on("click", ".btn-delete", function () { AdminPanelPage.openDelete("record", $(this).data("id")); });

    AdminPanelPage.submit("#admin-user-form", AdminPanelPage.saveUser);
    AdminPanelPage.submit("#admin-exercise-form", AdminPanelPage.saveExercise);
    AdminPanelPage.submit("#admin-category-form", AdminPanelPage.saveCategory);
    $("#admin-delete-confirm").off("click").on("click", AdminPanelPage.remove);

    // A DataTable in a hidden tab has no width yet: adjust the columns when its tab is shown
    $("#admin-tabs").off("shown.bs.tab").on("shown.bs.tab", function () {
      $.fn.dataTable.tables({ visible: true, api: true }).columns.adjust();
    });

    AdminPanelPage.loadUsers();
    AdminPanelPage.loadCategories();
    AdminPanelPage.loadExercises();
    AdminPanelPage.loadWorkouts();
    AdminPanelPage.loadRecords();
  },

  submit: function (form, handler) {
    $(form).off("submit").on("submit", function (event) {
      event.preventDefault();
      handler(Utils.formData(form));
    });
  },

  find: function (list, id) {
    return list.find(function (x) { return Number(x.id) === Number(id); });
  },

  // Edit + delete buttons (or view + delete) for a table row
  actions: function (id, first) {
    const firstButton = first === "view"
      ? '<button type="button" class="btn btn-sm btn-light btn-view" data-id="' + id + '" aria-label="View"><i class="bi bi-eye"></i></button> '
      : first === "edit"
        ? '<button type="button" class="btn btn-sm btn-light btn-edit" data-id="' + id + '" aria-label="Edit"><i class="bi bi-pencil"></i></button> '
        : "";
    return firstButton + '<button type="button" class="btn btn-sm btn-light text-danger btn-delete" data-id="' + id + '" aria-label="Delete"><i class="bi bi-trash"></i></button>';
  },

  dateColumn: function (field) {
    return { data: field, className: "text-nowrap",
      render: function (d, kind) { return kind === "display" ? Utils.formatDate(String(d).substring(0, 10)) : d; } };
  },

  table: function (selector, columns, rows, order) {
    const table = Utils.datatable(selector, columns, rows, { order: order, layout: AdminPanelPage.TABLE_LAYOUT });
    table.search($(selector).closest(".tab-pane").find(".admin-search-input").val()).draw();
  },

  // ---------- Users ----------
  loadUsers: function () {
    UserService.getAll(function (users) {
      AdminPanelPage.users = users;
      $("#admin-stat-users").text(users.length);
      const options = '<option value="">All users</option>' + users.map(function (u) {
        return '<option value="' + u.id + '">' + Utils.escape(u.full_name) + "</option>";
      }).join("");
      $(".admin-user-filter").each(function () {
        const keep = $(this).val();
        $(this).html(options).val(AdminPanelPage.find(users, keep) ? keep : "");
      });
      AdminPanelPage.renderUsers();
    });
  },

  renderUsers: function () {
    // Workouts per user, counted from the list of all workouts (once it is loaded)
    const counts = {};
    AdminPanelPage.allWorkouts.forEach(function (w) { counts[w.user_id] = (counts[w.user_id] || 0) + 1; });
    AdminPanelPage.table("#admin-users-table", [
      { data: "id", className: "text-body-secondary" },
      { data: "full_name", className: "text-nowrap",
        render: function (d, kind) { return kind === "display" ? '<span class="avatar avatar-sm me-2">' + Utils.escape(Utils.initials(d)) + "</span>" + Utils.escape(d) : d; } },
      { data: "email", render: function (d) { return Utils.escape(d); } },
      { data: "role", render: function (d) {
        return d === Constants.ADMIN_ROLE
          ? '<span class="badge rounded-pill text-bg-warning">Admin</span>'
          : '<span class="badge rounded-pill bg-primary-subtle text-primary-emphasis">User</span>';
      } },
      { data: "id", render: function (id) { return counts[id] || 0; } },
      AdminPanelPage.dateColumn("created_at"),
      { data: "id", className: "text-end text-nowrap", orderable: false, searchable: false,
        render: function (id) { return AdminPanelPage.actions(id, "edit"); } },
    ], AdminPanelPage.users, [[0, "asc"]]);
  },

  openUser: function (id) {
    AdminPanelPage.editId = id;
    $("#admin-user-form")[0].reset();
    Utils.formError("#admin-user-form-error", null);
    $("#admin-user-modal-title").text(id ? "Edit user" : "Add user");
    $("#admin-user-password-hint").text(id ? "Leave empty to keep the current password." : "At least 8 characters, with a letter and a number.");
    if (id) {
      Utils.fillForm("#admin-user-form", AdminPanelPage.find(AdminPanelPage.users, id));
    }
    Utils.showModal("#admin-user-modal");
  },

  saveUser: function (user) {
    if (AdminPanelPage.editId && user.password === "") {
      delete user.password; // keep the current password
    }
    AdminPanelPage.save("#admin-user", user, UserService, AdminPanelPage.loadUsers, "User saved.");
  },

  // ---------- Exercises ----------
  loadExercises: function () {
    ExerciseService.getAll(function (exercises) {
      AdminPanelPage.exercises = exercises;
      $("#admin-stat-exercises").text(exercises.length);
      AdminPanelPage.table("#admin-exercises-table", [
        { data: "id", className: "text-body-secondary" },
        { data: "exercise_name", className: "fw-semibold", render: function (d) { return Utils.escape(d); } },
        { data: "category_name", render: function (d) { return Utils.escape(d); } },
        { data: "exercise_type", render: function (d) { return '<span class="badge text-bg-light">' + Utils.label(d) + "</span>"; } },
        { data: "muscle_group", render: function (d) { return d ? Utils.escape(Utils.label(d)) : "–"; } },
        { data: "id", className: "text-end text-nowrap", orderable: false, searchable: false,
          render: function (id) { return AdminPanelPage.actions(id, "edit"); } },
      ], exercises, [[0, "asc"]]);
    });
  },

  openExercise: function (id) {
    AdminPanelPage.editId = id;
    $("#admin-exercise-form")[0].reset();
    Utils.formError("#admin-exercise-form-error", null);
    $("#admin-exercise-modal-title").text(id ? "Edit exercise" : "Add exercise");
    $("#admin-exercise-category").html('<option value="">Choose...</option>' + AdminPanelPage.categories.map(function (c) {
      return '<option value="' + c.id + '">' + Utils.escape(c.category_name) + " (" + Utils.label(c.exercise_type) + ")</option>";
    }).join(""));
    $("#admin-exercise-muscle option.imported").remove();
    if (id) {
      const exercise = AdminPanelPage.find(AdminPanelPage.exercises, id);
      // An imported exercise may have a muscle group that is not in the list: add it so it is kept
      if (exercise.muscle_group && !$("#admin-exercise-muscle option[value='" + exercise.muscle_group.replace(/'/g, "") + "']").length) {
        $("#admin-exercise-muscle").append($("<option>", { value: exercise.muscle_group, text: Utils.label(exercise.muscle_group), class: "imported" }));
      }
      Utils.fillForm("#admin-exercise-form", exercise);
    }
    Utils.showModal("#admin-exercise-modal");
  },

  saveExercise: function (exercise) {
    AdminPanelPage.save("#admin-exercise", exercise, ExerciseService, function () {
      AdminPanelPage.loadExercises();
      AdminPanelPage.loadCategories(); // the exercise count per category changed
    }, "Exercise saved.");
  },

  // ---------- Categories ----------
  loadCategories: function () {
    ExerciseCategoryService.getAll(function (categories) {
      AdminPanelPage.categories = categories;
      $("#admin-stat-categories").text(categories.length);
      AdminPanelPage.table("#admin-categories-table", [
        { data: "id", className: "text-body-secondary" },
        { data: "category_name", className: "fw-semibold", render: function (d) { return Utils.escape(d); } },
        { data: "exercise_type", render: function (d) { return '<span class="badge text-bg-light">' + Utils.label(d) + "</span>"; } },
        { data: "description", className: "text-body-secondary small", orderable: false, render: function (d) { return Utils.escape(d || ""); } },
        { data: "exercise_count" },
        { data: "id", className: "text-end text-nowrap", orderable: false, searchable: false,
          render: function (id) { return AdminPanelPage.actions(id, "edit"); } },
      ], categories, [[0, "asc"]]);
    });
  },

  openCategory: function (id) {
    AdminPanelPage.editId = id;
    $("#admin-category-form")[0].reset();
    Utils.formError("#admin-category-form-error", null);
    $("#admin-category-modal-title").text(id ? "Edit category" : "Add category");
    if (id) {
      Utils.fillForm("#admin-category-form", AdminPanelPage.find(AdminPanelPage.categories, id));
    }
    Utils.showModal("#admin-category-modal");
  },

  saveCategory: function (category) {
    AdminPanelPage.save("#admin-category", category, ExerciseCategoryService, function () {
      AdminPanelPage.loadCategories();
      AdminPanelPage.loadExercises(); // the category name is shown in the exercise list
    }, "Category saved.");
  },

  // Create or update through a service; prefix = "#admin-user" etc. (the modal, its save button and error box)
  save: function (prefix, data, service, reload, message) {
    const button = $(prefix + "-save");
    Utils.busy(button, true);
    const done = function () {
      Utils.busy(button, false);
      Utils.hideModal(prefix + "-modal");
      toastr.success(message);
      reload();
    };
    const failed = function (error) {
      Utils.busy(button, false);
      Utils.formError(prefix + "-form-error", error); // e.g. "An exercise named 'Squat' already exists."
    };
    if (AdminPanelPage.editId) {
      service.update(AdminPanelPage.editId, data, done, failed);
    } else {
      service.create(data, done, failed);
    }
  },

  // ---------- Workouts of all users ----------
  loadWorkouts: function () {
    const userId = $("#admin-workouts-user").val();
    WorkoutService.getAll(userId ? { user_id: userId } : null, function (workouts) {
      AdminPanelPage.workouts = workouts;
      if (!userId) {
        AdminPanelPage.allWorkouts = workouts;
        $("#admin-stat-workouts").text(workouts.length);
        AdminPanelPage.renderUsers();
      }
      AdminPanelPage.table("#admin-workouts-table", [
        AdminPanelPage.dateColumn("workout_date"),
        { data: "user_name", className: "text-nowrap", render: function (d) { return Utils.escape(d || ""); } },
        { data: "workout_type", render: function (d) { return '<span class="badge rounded-pill bg-primary-subtle text-primary-emphasis">' + Utils.escape(d) + "</span>"; } },
        { data: "duration_minutes", className: "text-nowrap",
          render: function (d, kind) { return kind === "display" ? (d === null ? "–" : d + " min") : Number(d || 0); } },
        { data: "exercise_count" },
        { data: "id", className: "text-end text-nowrap", orderable: false, searchable: false,
          render: function (id) { return AdminPanelPage.actions(id, "view"); } },
      ], workouts, [[0, "desc"]]);
    });
  },

  openWorkout: function (id) {
    const workout = AdminPanelPage.find(AdminPanelPage.workouts, id);
    $("#admin-workout-title").text(workout.workout_type + " · " + (workout.user_name || ""));
    $("#admin-workout-subtitle").text(WorkoutHistoryPage.subtitle(workout));
    $("#admin-workout-body").html('<p class="text-body-secondary">Loading...</p>');
    Utils.showModal("#admin-workout-modal");
    WorkoutService.getExercises(id, function (exercises) {
      $("#admin-workout-body").html(WorkoutHistoryPage.detailHtml(workout, exercises));
    });
  },

  // ---------- Personal records of all users ----------
  loadRecords: function () {
    const userId = $("#admin-records-user").val();
    PersonalRecordService.getAll(userId ? { user_id: userId } : null, function (records) {
      AdminPanelPage.records = records;
      AdminPanelPage.table("#admin-records-table", [
        AdminPanelPage.dateColumn("achieved_date"),
        { data: "user_name", className: "text-nowrap", render: function (d) { return Utils.escape(d || ""); } },
        { data: "exercise_name", className: "fw-semibold", render: function (d) { return Utils.escape(d); } },
        { data: null, className: "text-nowrap", orderable: false, render: function (r) { return Utils.escape(Utils.recordText(r)); } },
        { data: "id", className: "text-end text-nowrap", orderable: false, searchable: false,
          render: function (id) { return AdminPanelPage.actions(id, null); } },
      ], records, [[0, "desc"]]);
    });
  },

  // ---------- Delete (one modal for every tab) ----------
  openDelete: function (kind, id) {
    const names = {
      user: function () { const u = AdminPanelPage.find(AdminPanelPage.users, id); return "user " + u.full_name + " (with all their workouts and records)"; },
      exercise: function () { return "exercise " + AdminPanelPage.find(AdminPanelPage.exercises, id).exercise_name; },
      category: function () { return "category " + AdminPanelPage.find(AdminPanelPage.categories, id).category_name; },
      workout: function () { const w = AdminPanelPage.find(AdminPanelPage.workouts, id); return w.workout_type + " of " + w.user_name + " (" + Utils.formatDate(w.workout_date) + ")"; },
      record: function () { const r = AdminPanelPage.find(AdminPanelPage.records, id); return r.exercise_name + " record of " + r.user_name; },
    };
    AdminPanelPage.toDelete = { kind: kind, id: id };
    $("#admin-delete-name").text(names[kind]());
    Utils.formError("#admin-delete-error", null);
    Utils.showModal("#admin-delete-modal");
  },

  remove: function () {
    const target = AdminPanelPage.toDelete;
    const button = $("#admin-delete-confirm");
    Utils.busy(button, true);
    AdminPanelPage.DELETE[target.kind](target.id, function () {
      Utils.busy(button, false);
      Utils.hideModal("#admin-delete-modal");
      toastr.success("Deleted.");
      // Load again everything the delete can change
      if (target.kind === "user") { AdminPanelPage.loadUsers(); AdminPanelPage.loadRecords(); }
      if (target.kind === "exercise" || target.kind === "category") { AdminPanelPage.loadExercises(); AdminPanelPage.loadCategories(); }
      if (target.kind === "record") { AdminPanelPage.loadRecords(); }
      if (target.kind !== "exercise" && target.kind !== "category" && target.kind !== "record") { AdminPanelPage.loadWorkouts(); }
    }, function (message) {
      Utils.busy(button, false);
      Utils.formError("#admin-delete-error", message); // e.g. a category that still has exercises
    });
  },
};
