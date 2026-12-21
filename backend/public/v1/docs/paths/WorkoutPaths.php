<?php
use OpenApi\Attributes as OA;

/* Documents rest/routes/WorkoutRoutes.php */
class WorkoutPaths
{
    #[OA\Get(
        path: '/workouts',
        tags: ['workouts'],
        summary: 'List workouts (a user: their own, an admin: all)',
        description: 'The same URL gives different data: a user always gets only their own workouts (user_id is ignored); an admin gets every workout with user_name, or one user\'s with ?user_id=.',
        parameters: [new OA\Parameter(name: 'user_id', in: 'query', required: false, description: 'Admins only: the workouts of one user', schema: new OA\Schema(type: 'integer'))],
        responses: [
            new OA\Response(response: 200, description: 'The workouts',
                content: new OA\JsonContent(type: 'array', items: new OA\Items(ref: '#/components/schemas/Workout'))),
            new OA\Response(response: 401, description: 'Missing, invalid or expired token', content: new OA\JsonContent(ref: '#/components/schemas/Error'))
        ]
    )]
    public function getWorkouts() {}

    #[OA\Get(
        path: '/workouts/{id}',
        tags: ['workouts'],
        summary: 'Get one workout',
        parameters: [new OA\Parameter(name: 'id', in: 'path', required: true, example: 2, schema: new OA\Schema(type: 'integer'))],
        responses: [
            new OA\Response(response: 200, description: 'The workout', content: new OA\JsonContent(ref: '#/components/schemas/Workout')),
            new OA\Response(response: 401, description: 'Missing, invalid or expired token', content: new OA\JsonContent(ref: '#/components/schemas/Error')),
            new OA\Response(response: 403, description: 'Not your workout', content: new OA\JsonContent(ref: '#/components/schemas/Error')),
            new OA\Response(response: 404, description: 'Workout not found', content: new OA\JsonContent(ref: '#/components/schemas/Error'))
        ]
    )]
    public function getWorkoutsById() {}

    #[OA\Post(
        path: '/workouts',
        tags: ['workouts'],
        summary: 'Log a workout with its exercises',
        description: 'The owner comes from the token (an admin may send another user_id). The workout and all rows of exercises are saved in one transaction: if one row breaks a rule (fields per exercise type), nothing is saved and the message names the row ("Exercise 2: ...").',
        requestBody: new OA\RequestBody(required: true, content: new OA\JsonContent(ref: '#/components/schemas/WorkoutInput')),
        responses: [
            new OA\Response(response: 201, description: 'The new workout', content: new OA\JsonContent(ref: '#/components/schemas/Workout')),
            new OA\Response(response: 400, description: 'Invalid data, a date in the future or an invalid exercise row', content: new OA\JsonContent(ref: '#/components/schemas/Error')),
            new OA\Response(response: 401, description: 'Missing, invalid or expired token', content: new OA\JsonContent(ref: '#/components/schemas/Error'))
        ]
    )]
    public function postWorkouts() {}

    #[OA\Put(
        path: '/workouts/{id}',
        tags: ['workouts'],
        summary: 'Update a workout',
        description: 'The owner never changes. With "exercises" the rows of the workout are replaced by the new list (one transaction); without it only the workout fields change.',
        parameters: [new OA\Parameter(name: 'id', in: 'path', required: true, example: 2, schema: new OA\Schema(type: 'integer'))],
        requestBody: new OA\RequestBody(required: true, content: new OA\JsonContent(ref: '#/components/schemas/WorkoutInput')),
        responses: [
            new OA\Response(response: 200, description: 'The updated workout', content: new OA\JsonContent(ref: '#/components/schemas/Workout')),
            new OA\Response(response: 400, description: 'Invalid data, a date in the future or an invalid exercise row', content: new OA\JsonContent(ref: '#/components/schemas/Error')),
            new OA\Response(response: 401, description: 'Missing, invalid or expired token', content: new OA\JsonContent(ref: '#/components/schemas/Error')),
            new OA\Response(response: 403, description: 'Not your workout', content: new OA\JsonContent(ref: '#/components/schemas/Error')),
            new OA\Response(response: 404, description: 'Workout not found', content: new OA\JsonContent(ref: '#/components/schemas/Error'))
        ]
    )]
    public function putWorkoutsById() {}

    #[OA\Delete(
        path: '/workouts/{id}',
        tags: ['workouts'],
        summary: 'Delete a workout and its exercises',
        parameters: [new OA\Parameter(name: 'id', in: 'path', required: true, example: 7, schema: new OA\Schema(type: 'integer'))],
        responses: [
            new OA\Response(response: 200, description: 'Deleted', content: new OA\JsonContent(ref: '#/components/schemas/Message')),
            new OA\Response(response: 401, description: 'Missing, invalid or expired token', content: new OA\JsonContent(ref: '#/components/schemas/Error')),
            new OA\Response(response: 403, description: 'Not your workout', content: new OA\JsonContent(ref: '#/components/schemas/Error')),
            new OA\Response(response: 404, description: 'Workout not found', content: new OA\JsonContent(ref: '#/components/schemas/Error'))
        ]
    )]
    public function deleteWorkoutsById() {}

    #[OA\Get(
        path: '/workouts/{id}/exercises',
        tags: ['workouts', 'workout exercises'],
        summary: 'Exercises of one workout',
        parameters: [new OA\Parameter(name: 'id', in: 'path', required: true, example: 4, schema: new OA\Schema(type: 'integer'))],
        responses: [
            new OA\Response(response: 200, description: 'The exercises with name, type and muscle group',
                content: new OA\JsonContent(type: 'array', items: new OA\Items(ref: '#/components/schemas/WorkoutExercise'))),
            new OA\Response(response: 401, description: 'Missing, invalid or expired token', content: new OA\JsonContent(ref: '#/components/schemas/Error')),
            new OA\Response(response: 403, description: 'Not your workout', content: new OA\JsonContent(ref: '#/components/schemas/Error')),
            new OA\Response(response: 404, description: 'Workout not found', content: new OA\JsonContent(ref: '#/components/schemas/Error'))
        ]
    )]
    public function getWorkoutsByIdExercises() {}
}
