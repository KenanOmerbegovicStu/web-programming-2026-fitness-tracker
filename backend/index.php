<?php
require __DIR__ . '/vendor/autoload.php';     // loads FlightPHP and firebase/php-jwt (installed by Composer)

require_once __DIR__ . '/config/config.php';
require_once __DIR__ . '/utils/Logger.php';
require_once __DIR__ . '/utils/Roles.php';
require_once __DIR__ . '/utils/exceptions.php';
require_once __DIR__ . '/middleware/AuthMiddleware.php';
require_once __DIR__ . '/middleware/RoleMiddleware.php';
require_once __DIR__ . '/middleware/ErrorMiddleware.php';
require_once __DIR__ . '/middleware/RequestLogMiddleware.php';
require_once __DIR__ . '/rest/services/AuthService.php';
require_once __DIR__ . '/rest/services/UserService.php';
require_once __DIR__ . '/rest/services/ExerciseCategoryService.php';
require_once __DIR__ . '/rest/services/ExerciseService.php';
require_once __DIR__ . '/rest/services/WorkoutService.php';
require_once __DIR__ . '/rest/services/WorkoutExerciseService.php';
require_once __DIR__ . '/rest/services/PersonalRecordService.php';
require_once __DIR__ . '/rest/services/WgerService.php';

// Register every service ONCE - every route can then call e.g. Flight::workout_service()
Flight::register('auth_service', 'AuthService');
Flight::register('user_service', 'UserService');
Flight::register('exercise_category_service', 'ExerciseCategoryService');
Flight::register('exercise_service', 'ExerciseService');
Flight::register('workout_service', 'WorkoutService');
Flight::register('workout_exercise_service', 'WorkoutExerciseService');
Flight::register('personal_record_service', 'PersonalRecordService');
Flight::register('wger_service', 'WgerService');

// Global middleware: every request is written to info.log, every exception becomes JSON (and is logged)
$request_logger = new RequestLogMiddleware();
Flight::before('start', function () use ($request_logger) {
    $request_logger->before();
});
$error_handler = new ErrorMiddleware();
Flight::map('error', [$error_handler, 'handle']);
Flight::map('notFound', [$error_handler, 'not_found']);

// Public routes - no token needed
Flight::route('GET /', function () {
    Flight::json(['app' => 'FitnessTracker API', 'message' => 'The backend is running.']);
});
require_once __DIR__ . '/rest/routes/AuthRoutes.php';

// Protected routes - AuthMiddleware runs before EVERY route in this group (401 without a valid token).
// Admin-only routes add RoleMiddleware themselves (403); ownership is checked in the services (403).
Flight::group('', function () {
    require_once __DIR__ . '/rest/routes/UserRoutes.php';
    require_once __DIR__ . '/rest/routes/ExerciseCategoryRoutes.php';
    require_once __DIR__ . '/rest/routes/ExerciseRoutes.php';
    require_once __DIR__ . '/rest/routes/WorkoutRoutes.php';
    require_once __DIR__ . '/rest/routes/WorkoutExerciseRoutes.php';
    require_once __DIR__ . '/rest/routes/PersonalRecordRoutes.php';
    require_once __DIR__ . '/rest/routes/ExternalRoutes.php';
}, [new AuthMiddleware()]);

Flight::start();                                // always the LAST line
