// Small helpers that every page script uses. No requests here (those are in js/services/).
const Utils = {
  // { name: value } of every field of a form; unchecked checkboxes are not included
  formData: function (formSelector) {
    const data = {};
    $.each($(formSelector).serializeArray(), function (i, field) {
      data[field.name] = field.value;
    });
    return data;
  },

  // Fill a form from an object: every field whose name is a key of the object
  fillForm: function (formSelector, data) {
    $(formSelector).find("[name]").each(function () {
      const name = $(this).attr("name");
      if (Object.prototype.hasOwnProperty.call(data, name)) {
        $(this).val(data[name] === null ? "" : data[name]);
      }
    });
  },

  // Text from the API is put into HTML only through this function, so "<script>" is shown, never run
  escape: function (value) {
    return $("<div>").text(value === null || value === undefined ? "" : String(value)).html();
  },

  // "2026-10-23" -> "23 Oct 2026"
  formatDate: function (value) {
    if (!value) {
      return "";
    }
    const parts = String(value).substring(0, 10).split("-");
    const date = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
    return date.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
  },

  // Today as YYYY-MM-DD in local time (for <input type="date"> and its max)
  today: function () {
    const now = new Date();
    return now.getFullYear() + "-" + String(now.getMonth() + 1).padStart(2, "0") + "-" + String(now.getDate()).padStart(2, "0");
  },

  // "muscle_gain" -> "Muscle gain"
  label: function (value) {
    if (!value) {
      return "";
    }
    const text = String(value).replace(/_/g, " ");
    return text.charAt(0).toUpperCase() + text.slice(1);
  },

  // 1800 -> "30:00", 3725 -> "1:02:05"
  formatSeconds: function (seconds) {
    if (seconds === null || seconds === undefined || seconds === "") {
      return "";
    }
    const total = Number(seconds);
    const h = Math.floor(total / 3600);
    const m = Math.floor((total % 3600) / 60);
    const s = total % 60;
    const mm = h > 0 ? String(m).padStart(2, "0") : String(m);
    return (h > 0 ? h + ":" : "") + mm + ":" + String(s).padStart(2, "0");
  },

  // "110.00" -> "110", "62.50" -> "62.5"
  formatNumber: function (value) {
    if (value === null || value === undefined || value === "") {
      return "";
    }
    return String(Number(value));
  },

  // A personal record as text, by exercise type: "140 kg × 3", "+10 kg × 12", "1:30 hold", "5 km in 30:00"
  recordText: function (r) {
    const kg = r.max_weight_kg !== null && Number(r.max_weight_kg) > 0 ? Utils.formatNumber(r.max_weight_kg) + " kg" : "";
    if (r.exercise_type === "cardio") {
      const distance = r.distance_km !== null ? Utils.formatNumber(r.distance_km) + " km in " : "";
      return distance + Utils.formatSeconds(r.duration_seconds) + (kg ? " (+" + kg + ")" : "");
    }
    const added = r.exercise_type === "bodyweight" && kg ? "+" + kg : kg;
    if (r.reps_achieved !== null) {
      return (added ? added + " × " : "") + r.reps_achieved + (added ? "" : " reps");
    }
    return Utils.formatSeconds(r.duration_seconds) + " hold" + (added ? " (" + added + ")" : "");
  },

  // One logged exercise as text: "5 × 5 @ 110 kg", "3 × 60 s", "30:00 · 5 km"
  setText: function (e) {
    const kg = e.weight_kg !== null && Number(e.weight_kg) > 0 ? Utils.formatNumber(e.weight_kg) + " kg" : "";
    if (e.exercise_type === "cardio") {
      return [Utils.formatSeconds(e.duration_seconds), e.distance_km !== null ? Utils.formatNumber(e.distance_km) + " km" : "", kg ? "+" + kg : ""]
        .filter(Boolean).join(" · ");
    }
    const amount = e.reps !== null ? e.reps : e.duration_seconds + " s";
    const weight = kg ? (e.exercise_type === "bodyweight" ? " +" : " @ ") + kg : "";
    return e.sets + " × " + amount + weight;
  },

  // Monday 00:00 of the current week, as YYYY-MM-DD
  weekStart: function () {
    const d = new Date();
    d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
    return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
  },

  // "Keno Test" -> "KT"
  initials: function (name) {
    return String(name || "?")
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map(function (part) { return part.charAt(0).toUpperCase(); })
      .join("");
  },

  showModal: function (selector) {
    bootstrap.Modal.getOrCreateInstance($(selector).get(0)).show();
  },

  hideModal: function (selector) {
    bootstrap.Modal.getOrCreateInstance($(selector).get(0)).hide();
  },

  // The backend's message in an alert box of a form (hidden again with message = null)
  formError: function (selector, message) {
    $(selector).text(message || "").toggleClass("d-none", !message);
  },

  // Disable a submit button while its request is running, so one click sends one request
  busy: function (button, isBusy) {
    $(button).prop("disabled", isBusy);
  },

  // A DataTable on a <table>; created again when the data changes
  datatable: function (tableSelector, columns, data, options) {
    const table = $(tableSelector);
    if ($.fn.DataTable.isDataTable(table)) {
      table.DataTable().destroy();
      table.find("tbody").empty();
    }
    return table.DataTable(
      $.extend(
        {
          data: data,
          columns: columns,
          pageLength: 10,
          lengthChange: false,
          autoWidth: false,
          language: { emptyTable: "Nothing here yet.", search: "", searchPlaceholder: "Search..." },
        },
        options || {}
      )
    );
  },
};
