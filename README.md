# FitnessTracker

IT 2001 Web Programming project, International Burch University, 2026/2027.

FitnessTracker is a single-page web application for logging workouts. Users record the exercises, sets,
reps and weight of each workout, browse the exercise library, track their personal records and follow
their progress over time. Admins manage the exercise library, exercise categories and users.

> Status: Milestone 4 (JWT authentication, role-based authorization, middleware, logging, frontend fully connected to the API). Validation and deployment follow in Milestone 5.

## Technology
- Frontend: HTML, CSS, JavaScript, jQuery, Bootstrap 5, jquery.spapp (SPA), DataTables, Chart.js, toastr
- Backend: PHP 8.2, FlightPHP (REST API), PDO, MySQL, swagger-php (OpenAPI), firebase/php-jwt (JWT), Composer
- Local server: XAMPP

## Entities and relationships

![ERD](docs/erd.png)

| Entity | Description | Relationships |
|---|---|---|
| users | accounts with a role (admin or user) | one user has many workouts and many personal records |
| exercise_categories | groups of exercises (strength, bodyweight, cardio, mobility); each category has a measurement type (weighted, bodyweight or cardio) that all its exercises use | one category has many exercises |
| exercises | the exercise library, managed by the admin, with the muscle group of each exercise | belongs to one category; used in many workout_exercises and personal_records |
| workouts | one training session of a user on a date | belongs to one user; has many workout_exercises |
| workout_exercises | one exercise inside a workout: sets, reps and weight for lifts (added weight for bodyweight), sets and duration for holds like the plank, duration and distance for cardio | links workouts and exercises (many-to-many) |
| personal_records | a user's best result for an exercise (weight x reps, a timed hold, or time and distance for cardio); a new record must beat the current one | belongs to one user and one exercise |

## Roles
| Role | Can do |
|---|---|
| admin | manage users, exercises and exercise categories; see all data |
| user | log, edit and delete own workouts; manage own personal records and profile; browse the exercise library |

Test accounts (created by `database/fitness_tracker.sql`):

| Role | E-mail | Password |
|---|---|---|
| admin | admin.test@example.com | Admin123! |
| user | keno.test@example.com | User123! |

## External API
wger Workout Manager API (https://wger.de/api/v2/): the "Discover exercises" section of the Exercise Library
lets users search exercises that are not in our library yet.

- Backend endpoint: `GET /external/exercises?search=squat` (`backend/rest/services/WgerService.php`). It calls
  wger `exerciseinfo` with a 5 second timeout and returns a clean list (name, category, muscles, equipment,
  short description, image, `in_library`), never the raw wger JSON.
- No API key is needed for the public exercise data; `WGER_BASE_URL`, `WGER_TIMEOUT` and `WGER_API_KEY` are in
  the configuration file anyway.
- If wger is slow or unavailable, the failure is written to `backend/logs/error.log` and the API answers 503
  with a friendly message; the rest of the application keeps working. Successful calls go to `backend/logs/info.log`.
- In the UI: Exercise Library -> **Discover exercises**. Results show the image, muscles and equipment, and
  mark exercises that are already in our library.

## Pages (SPA views)
The frontend is a single-page application built with jquery.spapp. Each view is a separate file in
`frontend/views/` and is loaded into `index.html` on its first visit, without a page reload.
Every view loads its data from the REST API with AJAX (through the files in `frontend/js/services/`);
no static data is left. Links, buttons and views for admins are hidden for other users, and the backend
checks the role again on every request.

| View | Hash | Who | What it shows |
|---|---|---|---|
| Login | `#login` | everyone | sign-in form |
| Register | `#register` | everyone | sign-up form with fitness goal and experience level |
| Dashboard | `#dashboard` | user | weekly stats, recent workouts, weekly goal, latest personal records |
| Log Workout | `#workout-log` | user | workout details and exercises; the fields follow the exercise type (sets/reps/weight, duration, distance) |
| Workout History | `#workout-history` | user | table of own workouts with details, edit and delete |
| Exercise Library | `#exercise-library` | user | exercises grouped by category; **Discover exercises** tab (wger API) |
| Progress | `#progress` | user | statistics, progress chart (Chart.js), personal records CRUD |
| Profile | `#profile` | user | edit profile, change password, delete account |
| Admin Panel | `#admin-panel` | admin | manage users, exercises and exercise categories |

## Running locally
1. Clone the repository into `xampp/htdocs/` and start Apache in XAMPP.
2. Open `http://localhost/<repository-folder>/frontend/`.

The app must be opened through `http://localhost`, not by double-clicking `index.html`: the views are
loaded with AJAX, and browsers block those requests for `file://` pages.

### Database and configuration
3. Start MySQL and import `database/fitness_tracker.sql` (MySQL Workbench / DBeaver: open the file and run
   the whole script; phpMyAdmin: Import). It creates the database `fitness_tracker` with all tables and
   sample data, and can be imported again at any time to reset the data.
4. Copy `backend/config/config.example.php` to `backend/config/config.php` and set your database values
   (host, port, name, user, password) and your own `JWT_SECRET` (at least 32 random characters, e.g.
   `php -r "echo bin2hex(random_bytes(32));"`). `config.php` is in `.gitignore` and is never committed.
5. Install the PHP packages: run `composer install` in the `backend` folder (creates `backend/vendor/`, which
   is not committed). `composer.json` pins the platform to PHP 8.2, so the packages also work on XAMPP's PHP.
6. Test the layers from the `backend` folder: `php rest/dao/test.php` calls every DAO method and
   `php rest/services/test.php` tries to break every business rule. Both delete everything they add.

### REST API
The API runs at `http://localhost/<repository-folder>/backend/` (Apache sends every URL to `backend/index.php`
through `backend/.htaccess`; `mod_rewrite` must be enabled, as it is in XAMPP by default).
Every error has the same JSON shape, e.g. `{"status": 404, "error": "Workout not found."}`.

| Resource | Endpoints | Who |
|---|---|---|
| Auth | `POST /auth/register` · `POST /auth/login` | public |
| Own account | `GET, PUT, DELETE /auth/me` · `PUT /auth/me/password` | logged in |
| Users | `GET, POST /users` · `GET, PUT, DELETE /users/{id}` | admin |
| User data | `GET /users/{id}/workouts` (`?limit=`, `?from=&to=`) · `GET /users/{id}/stats` · `GET /users/{id}/progress` · `GET /users/{id}/personal-records` | the user themself or admin |
| Exercise categories | `GET /exercise-categories` · `GET /exercise-categories/{id}` · `GET /exercise-categories/{id}/exercises` | logged in |
| | `POST /exercise-categories` · `PUT, DELETE /exercise-categories/{id}` | admin |
| Exercises | `GET /exercises` (`?search=`, `?muscle_group=`, `?type=`) · `GET /exercises/{id}` | logged in |
| | `POST /exercises` · `PUT, DELETE /exercises/{id}` | admin |
| Workouts | `GET, POST /workouts` · `GET, PUT, DELETE /workouts/{id}` · `GET /workouts/{id}/exercises` | owner or admin |
| Workout exercises | `POST /workout-exercises` · `GET, PUT, DELETE /workout-exercises/{id}` | owner of the workout or admin |
| Personal records | `GET, POST /personal-records` · `GET, PUT, DELETE /personal-records/{id}` | owner or admin |
| External (wger) | `GET /external/exercises?search=` | logged in |

### Authentication, middleware and logs
- `POST /auth/login` returns a JWT (valid 24 hours, `JWT_EXPIRATION` in the config). The frontend sends it
  with every request as `Authorization: Bearer <token>`; the current user is always read from the token.
- Middleware (`backend/middleware/`): `AuthMiddleware` runs before every protected route (401 if the token
  is missing, invalid or expired); `RoleMiddleware` is added to admin-only routes (403); `RequestLogMiddleware`
  writes every request to the info log; `ErrorMiddleware` turns every exception into JSON without stack
  traces, SQL or file paths and writes it to the error log. Ownership is checked in the services (403).
- In the frontend, a 401 removes the token and opens the login page; a 403 shows a message.
- `backend/logs/info.log`: every request (time, method, route, status, user, role, duration), logins,
  registrations and wger calls, e.g. `[2026-12-18 22:38:29] INFO GET /workouts 200 user=1 role=admin 18ms`.
- `backend/logs/error.log`: exceptions, database errors, failed logins, 401/403 and wger failures, e.g.
  `[2026-12-18 22:33:43] ERROR POST /auth/login 401 user=- role=- Invalid email or password.`
- The logs are not committed (`.gitignore`).

## Links
- Swagger documentation (local): `http://localhost/<repository-folder>/backend/public/v1/docs/`
  (the OpenAPI JSON itself: `.../backend/public/v1/docs/swagger.php`)
- Deployed application: added in Milestone 5
