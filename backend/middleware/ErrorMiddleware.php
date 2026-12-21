<?php
/**
 * Error handling: every exception becomes {"status": ..., "error": "..."}.
 * A HttpException (400, 401, 403, 404, 503) keeps its status and message; anything else (PDOException, a bug)
 * becomes 500 with a general message. 401, 403, 404 and 500 are written to error.log - the details of a 500
 * (class, message, file:line) go only to the log, never to the client.
 * 400 and 503 are not logged here: a 400 is a normal answer to wrong input, and WgerService logs its own failures.
 */
class ErrorMiddleware
{
    public function handle(Throwable $e)
    {
        if ($e instanceof HttpException) {
            $status = $e->get_status();
            $message = $e->getMessage();
            if (in_array($status, [401, 403, 404], true)) {
                $this->log($status, $message);
            }
        } else {
            $status = 500;
            $message = 'Something went wrong on the server. Please try again later.';
            $this->log(500, get_class($e) . ': ' . $e->getMessage()
                . ' (' . basename($e->getFile()) . ':' . $e->getLine() . ')');
        }
        $this->send($status, $message);
    }

    /** A URL that matches no route, e.g. GET /workouts/abc */
    public function not_found()
    {
        $message = 'Endpoint ' . $this->endpoint() . ' does not exist.';
        $this->log(404, $message);
        $this->send(404, $message);
    }

    private function send($status, $message)
    {
        // A middleware may have started an output buffer before it threw: throw away its half-written output
        while (ob_get_level() > 0) {
            ob_end_clean();
        }
        Flight::response()
            ->clearBody()
            ->status($status)
            ->header('Content-Type', 'application/json')
            ->write(json_encode(['status' => $status, 'error' => $message]))
            ->send();
    }

    /** [2026-12-01 14:05:13] ERROR POST /workouts 403 user=2 role=user You do not have permission to do this. */
    private function log($status, $message)
    {
        $user = Flight::get('user');
        Logger::error($this->endpoint() . " $status user=" . ($user['id'] ?? '-') . ' role=' . ($user['role'] ?? '-')
            . " $message");
    }

    private function endpoint()
    {
        $request = Flight::request();
        return $request->method . ' ' . strtok($request->url, '?');
    }
}
