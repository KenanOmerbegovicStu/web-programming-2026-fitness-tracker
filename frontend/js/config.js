// Settings of the frontend. The backend folder lives next to the frontend folder, so the API URL is computed
// from the address of the page: http://localhost/fitness-tracker/frontend/ -> http://localhost/fitness-tracker/backend/
// It works locally and after deployment without editing. Never write http://localhost/... into another file.
const Constants = {
  API_BASE_URL: window.location.origin + window.location.pathname.replace(/frontend\/.*$/, "backend/"),
  ADMIN_ROLE: "admin",
  USER_ROLE: "user",
  TOKEN_KEY: "fitnesstracker_token",
};
