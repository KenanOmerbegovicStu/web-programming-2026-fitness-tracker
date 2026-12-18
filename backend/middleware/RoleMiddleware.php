<?php
/**
 * Authorization by role: ->addMiddleware(new RoleMiddleware([Roles::ADMIN])).
 * Runs after AuthMiddleware (the group middleware runs first), so a request without a token gets 401, not 403.
 */
class RoleMiddleware
{
    private $allowed_roles;

    public function __construct($allowed_roles)
    {
        $this->allowed_roles = $allowed_roles;
    }

    public function before($params)
    {
        $user = Flight::get('user');
        // strict comparison: a missing role (null) is never in the list - deny by default
        if (!in_array($user['role'] ?? null, $this->allowed_roles, true)) {
            throw new ForbiddenException('You do not have permission to do this.');
        }
    }
}
