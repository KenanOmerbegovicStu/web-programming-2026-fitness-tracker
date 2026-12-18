<?php
// The same URL gives different data: a user gets their own records, an admin every record (?user_id=2: one user's).
Flight::route('GET /personal-records', function () {
    $user_id = Flight::request()->query['user_id'] ?? null;
    Flight::json(Flight::personal_record_service()->get_all_for(Flight::get('user'), $user_id));
});

Flight::route('GET /personal-records/@id:[0-9]+', function ($id) {
    Flight::json(Flight::personal_record_service()->get_by_id($id, Flight::get('user')));
});

/** Body: { "exercise_id": 3, "max_weight_kg": 115, "reps_achieved": 5, "achieved_date": "2026-11-20" } */
Flight::route('POST /personal-records', function () {
    $data = Flight::request()->data->getData();
    Flight::json(Flight::personal_record_service()->add($data, Flight::get('user')), 201);
});

Flight::route('PUT /personal-records/@id:[0-9]+', function ($id) {
    $data = Flight::request()->data->getData();
    Flight::json(Flight::personal_record_service()->update($data, $id, Flight::get('user')));
});

Flight::route('DELETE /personal-records/@id:[0-9]+', function ($id) {
    Flight::personal_record_service()->delete($id, Flight::get('user'));
    Flight::json(['message' => 'Personal record deleted.']);
});
