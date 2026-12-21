<?php
// Managing accounts is admin-only. A user manages their own account with /auth/me (AuthRoutes.php).

Flight::route('GET /users', function () {
    Flight::json(Flight::user_service()->get_all());
})->addMiddleware(new RoleMiddleware([Roles::ADMIN]));

Flight::route('GET /users/@id:[0-9]+', function ($id) {
    Flight::json(Flight::user_service()->get_by_id($id));
})->addMiddleware(new RoleMiddleware([Roles::ADMIN]));

/** Body: { "email": "...", "full_name": "...", "password": "...", "role": "user", "fitness_goal": "strength", "experience_level": "beginner" } */
Flight::route('POST /users', function () {
    $data = Flight::request()->data->getData();
    Flight::json(Flight::user_service()->add($data), 201);
})->addMiddleware(new RoleMiddleware([Roles::ADMIN]));

Flight::route('PUT /users/@id:[0-9]+', function ($id) {
    $data = Flight::request()->data->getData();
    Flight::json(Flight::user_service()->update($data, $id));
})->addMiddleware(new RoleMiddleware([Roles::ADMIN]));

Flight::route('DELETE /users/@id:[0-9]+', function ($id) {
    Flight::user_service()->delete($id);
    Flight::json(['message' => 'User deleted.']);
})->addMiddleware(new RoleMiddleware([Roles::ADMIN]));

// The data of one user: a user may only ask for their own id (403 otherwise), an admin for any id.
// /users/2/workouts, ?limit=5 (dashboard), ?from=2026-10-01&to=2026-10-31 (history filter)
Flight::route('GET /users/@id:[0-9]+/workouts', function ($id) {
    $query = Flight::request()->query;
    $user = Flight::get('user');
    if (isset($query['limit'])) {
        Flight::json(Flight::workout_service()->get_recent($id, $query['limit'], $user));
    } elseif (isset($query['from']) || isset($query['to'])) {
        Flight::json(Flight::workout_service()->get_by_date_range($id, $query['from'] ?? '', $query['to'] ?? '', $user));
    } else {
        Flight::json(Flight::workout_service()->get_by_user($id, $user));
    }
});

// Totals for the dashboard: number of workouts, minutes and calories
Flight::route('GET /users/@id:[0-9]+/stats', function ($id) {
    Flight::json(Flight::workout_service()->get_stats_by_user($id, Flight::get('user')));
});

// Progress chart: /users/2/progress?exercise_id=3
Flight::route('GET /users/@id:[0-9]+/progress', function ($id) {
    $exercise_id = Flight::request()->query['exercise_id'] ?? '';
    Flight::json(Flight::workout_service()->get_progress($id, $exercise_id, Flight::get('user')));
});

Flight::route('GET /users/@id:[0-9]+/personal-records', function ($id) {
    Flight::json(Flight::personal_record_service()->get_by_user($id, Flight::get('user')));
});
