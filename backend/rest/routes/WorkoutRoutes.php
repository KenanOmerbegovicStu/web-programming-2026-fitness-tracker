<?php
// The same URL gives different data: a user gets their own workouts, an admin every workout (?user_id=2: one user's).
Flight::route('GET /workouts', function () {
    $user_id = Flight::request()->query['user_id'] ?? null;
    Flight::json(Flight::workout_service()->get_all_for(Flight::get('user'), $user_id));
});

Flight::route('GET /workouts/@id:[0-9]+', function ($id) {
    Flight::json(Flight::workout_service()->get_by_id($id, Flight::get('user')));
});

/**
 * Body: { "workout_date": "2026-11-20", "workout_type": "Leg Day", "duration_minutes": 60, "calories": 450, "notes": "",
 *         "exercises": [ { "exercise_id": 3, "sets": 5, "reps": 5, "weight_kg": 110 }, ... ] }
 * user_id comes from the token (an admin may send another user_id).
 */
Flight::route('POST /workouts', function () {
    $data = Flight::request()->data->getData();
    Flight::json(Flight::workout_service()->add($data, Flight::get('user')), 201);
});

// With "exercises" the exercise rows of the workout are replaced by the new list
Flight::route('PUT /workouts/@id:[0-9]+', function ($id) {
    $data = Flight::request()->data->getData();
    Flight::json(Flight::workout_service()->update($data, $id, Flight::get('user')));
});

// Its exercises are deleted with it (ON DELETE CASCADE)
Flight::route('DELETE /workouts/@id:[0-9]+', function ($id) {
    Flight::workout_service()->delete($id, Flight::get('user'));
    Flight::json(['message' => 'Workout deleted.']);
});

// The exercises of one workout
Flight::route('GET /workouts/@id:[0-9]+/exercises', function ($id) {
    Flight::json(Flight::workout_exercise_service()->get_by_workout($id, Flight::get('user')));
});
