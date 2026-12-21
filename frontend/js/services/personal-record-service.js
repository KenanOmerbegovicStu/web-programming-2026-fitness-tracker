// Requests of /personal-records. A user gets only their own records, an admin all of them (the backend decides).
const PersonalRecordService = {
  // params: { user_id: 2 } (admins only) or nothing
  getAll: function (params, onSuccess, onError) {
    RestClient.get("personal-records", params, onSuccess, onError);
  },
  create: function (record, onSuccess, onError) {
    RestClient.post("personal-records", record, onSuccess, onError);
  },
  update: function (id, record, onSuccess, onError) {
    RestClient.put("personal-records/" + id, record, onSuccess, onError);
  },
  remove: function (id, onSuccess, onError) {
    RestClient.delete("personal-records/" + id, onSuccess, onError);
  },
};
