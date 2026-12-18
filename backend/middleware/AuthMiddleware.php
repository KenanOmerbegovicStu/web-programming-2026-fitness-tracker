<?php
use Firebase\JWT\JWT;
use Firebase\JWT\Key;
use Firebase\JWT\ExpiredException;

/**
 * Authentication: runs before every protected route (the group in index.php).
 * No token, a changed token, a token signed with another secret or an expired token -> 401,
 * and the route never runs. Otherwise every route can use Flight::get('user')['id'] and ['role'].
 */
class AuthMiddleware
{
    public function before($params)
    {
        $token = $this->read_token();
        if (!$token) {
            throw new UnauthorizedException('Missing authentication token.');
        }
        try {
            $decoded = JWT::decode($token, new Key(Config::JWT_SECRET(), 'HS256'));
        } catch (ExpiredException $e) {
            throw new UnauthorizedException('Your session has expired. Please log in again.');
        } catch (Exception $e) {
            throw new UnauthorizedException('Invalid authentication token.');
        }

        // The user comes from the verified token, so the routes can trust it
        Flight::set('user', (array) $decoded->user);
        Flight::set('token_exp', $decoded->exp);
    }

    /** "Authorization: Bearer <token>" - Apache sometimes moves the header to REDIRECT_HTTP_AUTHORIZATION. */
    private function read_token()
    {
        $header = $_SERVER['HTTP_AUTHORIZATION'] ?? $_SERVER['REDIRECT_HTTP_AUTHORIZATION'] ?? '';
        if (preg_match('/^Bearer\s+(\S+)$/i', trim($header), $matches)) {
            return $matches[1];
        }
        return null;
    }
}
