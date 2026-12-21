<?php
/**
 * Request logging: one line in info.log for EVERY request, public or protected, also when it failed:
 * [2026-12-01 14:05:12] INFO GET /workouts 200 user=2 role=user 35ms
 * The status is only known at the very end of the request, so the line is written in a shutdown function.
 */
class RequestLogMiddleware
{
    public function before()
    {
        $start = microtime(true);
        register_shutdown_function(function () use ($start) {
            $request = Flight::request();
            $user = Flight::get('user');     // set by AuthMiddleware; empty for public routes
            $status = http_response_code() ?: 200;
            $ms = round((microtime(true) - $start) * 1000);
            Logger::info($request->method . ' ' . strtok($request->url, '?') . " $status"
                . ' user=' . ($user['id'] ?? '-') . ' role=' . ($user['role'] ?? '-') . " {$ms}ms");
        });
    }
}
