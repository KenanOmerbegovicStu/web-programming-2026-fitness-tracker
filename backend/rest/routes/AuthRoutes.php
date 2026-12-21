<?php
// Public: a user who is not logged in has no token yet. These two routes are outside the protected group.

/** Body: { "email": "...", "full_name": "...", "password": "...", "fitness_goal": "strength", "experience_level": "beginner" } */
Flight::route('POST /auth/register', function () {
    $data = Flight::request()->data->getData();
    Flight::json(Flight::auth_service()->register($data), 201);
});

/** Body: { "email": "keno.test@example.com", "password": "User123!" } -> { "user": {...}, "token": "..." } */
Flight::route('POST /auth/login', function () {
    $data = Flight::request()->data->getData();
    Flight::json(Flight::auth_service()->login($data));
});

// The logged-in user's own account: these routes need the token
Flight::route('GET /auth/me', function () {
    Flight::json(Flight::auth_service()->get_me(Flight::get('user')));
})->addMiddleware(new AuthMiddleware());

/** Body: { "email": "...", "full_name": "...", "fitness_goal": "...", "experience_level": "..." } */
Flight::route('PUT /auth/me', function () {
    $data = Flight::request()->data->getData();
    Flight::json(Flight::auth_service()->update_me($data, Flight::get('user')));
})->addMiddleware(new AuthMiddleware());

/** Body: { "current_password": "...", "new_password": "..." } */
Flight::route('PUT /auth/me/password', function () {
    $data = Flight::request()->data->getData();
    Flight::auth_service()->change_password($data, Flight::get('user'));
    Flight::json(['message' => 'Password changed.']);
})->addMiddleware(new AuthMiddleware());

Flight::route('DELETE /auth/me', function () {
    Flight::auth_service()->delete_me(Flight::get('user'));
    Flight::json(['message' => 'Account deleted.']);
})->addMiddleware(new AuthMiddleware());
