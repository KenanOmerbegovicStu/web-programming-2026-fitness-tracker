<?php
require_once __DIR__ . '/BaseService.php';
require_once __DIR__ . '/UserService.php';
require_once __DIR__ . '/../dao/UserDao.php';
require_once __DIR__ . '/../../utils/Logger.php';

use Firebase\JWT\JWT;

/** Register, log in, the token, and the logged-in user's own account (/auth/me). */
class AuthService extends BaseService
{
    protected $entity_name = 'User';
    private $user_service;

    public function __construct($dao = null, $user_service = null)
    {
        parent::__construct($dao ?? new UserDao());
        $this->user_service = $user_service ?? new UserService($this->dao);
    }

    /** A new account is always a regular user: "role": "admin" in the body is ignored. Answers like login(). */
    public function register($data)
    {
        $data['role'] = Roles::USER;
        $user = $this->user_service->add($data);         // validates and hashes the password
        Logger::info("REGISTER user={$user['id']} role={$user['role']}");
        return ['user' => $user, 'token' => $this->create_token($user)];
    }

    public function login($data)
    {
        Validator::required($data, ['email', 'password']);
        $email = strtolower(trim($data['email']));
        $user = $this->dao->get_by_email($email);

        // The same message for "unknown email" and "wrong password": nobody can find out which emails exist
        if (!$user || !password_verify((string) $data['password'], $user['password_hash'])) {
            Logger::error("LOGIN FAILED email=$email");
            throw new UnauthorizedException('Invalid email or password.');
        }
        unset($user['password_hash']);                    // never send the hash to the client
        Logger::info("LOGIN user={$user['id']} role={$user['role']}");
        return ['user' => $user, 'token' => $this->create_token($user)];
    }

    /** GET /auth/me - fresh data from the database (the token only has id, email, name and role). */
    public function get_me($current_user)
    {
        return $this->user_service->get_by_id($current_user['id']);
    }

    /**
     * PUT /auth/me - the profile form. The role and the password cannot be changed here.
     * Answers with a new token, because the name and email inside the old token may be out of date.
     */
    public function update_me($data, $current_user)
    {
        unset($data['role'], $data['password'], $data['password_hash']);
        $user = $this->user_service->update($data, $current_user['id']);
        return ['user' => $user, 'token' => $this->create_token($user)];
    }

    /** PUT /auth/me/password - the current password is checked before the new one is saved. */
    public function change_password($data, $current_user)
    {
        Validator::required($data, ['current_password', 'new_password']);
        $user = $this->user_service->get_by_id($current_user['id']);
        $with_hash = $this->dao->get_by_email($user['email']);
        if (!password_verify((string) $data['current_password'], $with_hash['password_hash'])) {
            throw new ValidationException('The current password is not correct.');
        }
        Validator::password($data['new_password'], 'new_password');
        $this->dao->update(['password_hash' => password_hash($data['new_password'], PASSWORD_BCRYPT)], $user['id']);
        Logger::info("PASSWORD CHANGED user={$user['id']}");
    }

    /** DELETE /auth/me - the account, its workouts and records are deleted (the last admin cannot be deleted). */
    public function delete_me($current_user)
    {
        $this->user_service->delete($current_user['id']);
        Logger::info("ACCOUNT DELETED user={$current_user['id']}");
    }

    /** The payload is only encoded, not encrypted: never put a password, hash or secret into it. */
    private function create_token($user)
    {
        $payload = [
            'user' => [
                'id'        => (int) $user['id'],
                'email'     => $user['email'],
                'full_name' => $user['full_name'],
                'role'      => $user['role']
            ],
            'iat' => time(),
            'exp' => time() + (int) Config::JWT_EXPIRATION()
        ];
        return JWT::encode($payload, Config::JWT_SECRET(), 'HS256');
    }
}
