<?php
require_once __DIR__ . '/../../utils/exceptions.php';
require_once __DIR__ . '/../../utils/Validator.php';
require_once __DIR__ . '/../../utils/Roles.php';

class BaseService
{
    protected $dao;
    /** Used in error messages, e.g. "Workout not found." */
    protected $entity_name = 'Entity';

    /** The DAO is passed in from outside (dependency injection), so a test can pass a fake one. */
    public function __construct($dao)
    {
        $this->dao = $dao;
    }

    public function get_all()
    {
        return $this->dao->get_all();
    }

    public function get_by_id($id)
    {
        $entity = $this->dao->get_by_id($id);
        if (!$entity) {
            throw new NotFoundException("{$this->entity_name} not found.");
        }
        return $entity;
    }

    public function add($entity)
    {
        $this->validate($entity);
        $created = $this->dao->add($entity);
        return $this->dao->get_by_id($created['id']);
    }

    public function update($entity, $id)
    {
        $this->get_by_id($id);              // 404 if it does not exist
        $this->validate($entity, $id);
        $this->dao->update($entity, $id);
        return $this->dao->get_by_id($id);
    }

    public function delete($id)
    {
        $this->get_by_id($id);
        $this->dao->delete($id);
    }

    /**
     * Throw a ValidationException when $entity breaks a rule.
     * $id is null when adding and the id of the entity when updating.
     */
    protected function validate($entity, $id = null)
    {
    }

    /**
     * Ownership: a user may only access their own rows, an admin every row.
     * Load the entity first (404), then check the owner (403).
     * $current_user = null (no logged-in user, e.g. rest/services/test.php) checks nothing - routes always pass it.
     */
    protected function check_owner($entity, $current_user)
    {
        if ($current_user === null || $current_user['role'] === Roles::ADMIN) {
            return;
        }
        if ((int) $entity['user_id'] !== (int) $current_user['id']) {
            throw new ForbiddenException("You can only access your own " . strtolower($this->entity_name) . "s.");
        }
    }

    /** /users/{id}/... : a user may only ask for their own id, an admin for any id. */
    protected function check_user_access($user_id, $current_user)
    {
        if ($current_user !== null && $current_user['role'] !== Roles::ADMIN
            && (int) $user_id !== (int) $current_user['id']) {
            throw new ForbiddenException("You can only access your own data.");
        }
    }

    /**
     * Mass assignment: user_id comes from the token, never from the body.
     * A user always works as themselves; an admin may name another user (default: themselves).
     */
    protected function set_owner($entity, $current_user)
    {
        if ($current_user !== null
            && ($current_user['role'] !== Roles::ADMIN || !$this->has_value($entity, 'user_id'))) {
            $entity['user_id'] = $current_user['id'];
        }
        return $entity;
    }

    /** An empty string from a form means "no value": turn it into NULL for optional columns. */
    protected function empty_to_null($entity, $fields)
    {
        foreach ($fields as $field) {
            if (array_key_exists($field, $entity) && is_string($entity[$field]) && trim($entity[$field]) === '') {
                $entity[$field] = null;
            }
        }
        return $entity;
    }

    /** Check an optional value only when it was sent (isset() is false for NULL). */
    protected function has_value($entity, $field)
    {
        return isset($entity[$field]) && trim((string) $entity[$field]) !== '';
    }
}
