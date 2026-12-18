<?php
require_once __DIR__ . '/BaseService.php';
require_once __DIR__ . '/../dao/WorkoutDao.php';
require_once __DIR__ . '/../dao/UserDao.php';
require_once __DIR__ . '/WorkoutExerciseService.php';

class WorkoutService extends BaseService
{
    protected $entity_name = 'Workout';
    private $user_dao;
    private $workout_exercise_service;

    public function __construct($dao = null, $user_dao = null, $workout_exercise_service = null)
    {
        parent::__construct($dao ?? new WorkoutDao());
        $this->user_dao = $user_dao ?? new UserDao();
        $this->workout_exercise_service = $workout_exercise_service ?? new WorkoutExerciseService();
    }

    /** GET /workouts - same URL, different data: an admin sees every workout (or one user's), a user only their own. */
    public function get_all_for($current_user, $user_id = null)
    {
        if ($current_user['role'] !== Roles::ADMIN) {
            return $this->dao->get_by_user($current_user['id']);
        }
        return $user_id ? $this->get_by_user($user_id) : $this->dao->get_all();
    }

    /** 404 if it does not exist, 403 if it belongs to somebody else. */
    public function get_by_id($id, $current_user = null)
    {
        $workout = parent::get_by_id($id);
        $this->check_owner($workout, $current_user);
        return $workout;
    }

    /**
     * A workout can be saved together with its exercises: "exercises": [{ "exercise_id": 3, "sets": 5, ... }, ...].
     * Everything is saved in ONE transaction: if one exercise row is invalid, nothing is saved.
     */
    public function add($workout, $current_user = null)
    {
        $workout = $this->set_owner($this->normalize($workout), $current_user);
        $exercises = $this->read_exercises($workout);
        $this->validate($workout);

        $this->dao->begin_transaction();
        try {
            $created = $this->dao->add($workout);
            if ($exercises !== null) {
                $this->save_exercises($created['id'], $exercises);
            }
            $this->dao->commit();
        } catch (Throwable $e) {
            $this->dao->rollback();
            throw $e;
        }
        return $this->dao->get_by_id($created['id']);
    }

    /** Without "exercises" only the workout changes; with "exercises" its rows are replaced by the new list. */
    public function update($workout, $id, $current_user = null)
    {
        $existing = $this->get_by_id($id, $current_user);
        $workout = $this->normalize($workout);
        // Rule: a workout never changes its owner
        $workout['user_id'] = $existing['user_id'];
        $exercises = $this->read_exercises($workout);
        $this->validate($workout, $id);

        $this->dao->begin_transaction();
        try {
            $this->dao->update($workout, $id);
            if ($exercises !== null) {
                $this->workout_exercise_service->delete_by_workout($id);
                $this->save_exercises($id, $exercises);
            }
            $this->dao->commit();
        } catch (Throwable $e) {
            $this->dao->rollback();
            throw $e;
        }
        return $this->dao->get_by_id($id);
    }

    /** Its exercises are deleted with it (ON DELETE CASCADE). */
    public function delete($id, $current_user = null)
    {
        $this->get_by_id($id, $current_user);
        $this->dao->delete($id);
    }

    /** Workout History of one user, newest first. */
    public function get_by_user($user_id, $current_user = null)
    {
        $this->check_user($user_id, $current_user);
        return $this->dao->get_by_user($user_id);
    }

    /** Dashboard: the last few workouts. */
    public function get_recent($user_id, $limit, $current_user = null)
    {
        $this->check_user($user_id, $current_user);
        Validator::integer($limit, 'limit', 1, 20);
        return $this->dao->get_recent($user_id, $limit);
    }

    /** Workout History filter: from and to are both included. */
    public function get_by_date_range($user_id, $from, $to, $current_user = null)
    {
        $this->check_user($user_id, $current_user);
        Validator::date($from, 'from');
        Validator::date($to, 'to');
        if ($from > $to) {
            throw new ValidationException("The date 'from' must not be after the date 'to'.");
        }
        return $this->dao->get_by_date_range($user_id, $from, $to);
    }

    /** Totals for the dashboard and progress views. */
    public function get_stats_by_user($user_id, $current_user = null)
    {
        $this->check_user($user_id, $current_user);
        // SUM() comes back from MySQL as a string ("425"): the API always answers with numbers
        return array_map('intval', $this->dao->get_stats_by_user($user_id));
    }

    /** Progress chart: how one exercise developed over the user's workouts. */
    public function get_progress($user_id, $exercise_id, $current_user = null)
    {
        $this->check_user($user_id, $current_user);
        return $this->workout_exercise_service->get_progress($user_id, $exercise_id);
    }

    protected function validate($workout, $id = null)
    {
        Validator::required($workout, ['user_id', 'workout_date', 'workout_type']);
        Validator::integer($workout['user_id'], 'user_id', 1);
        if (!$this->user_dao->get_by_id($workout['user_id'])) {
            throw new ValidationException("The selected user does not exist.");
        }
        // Rule: you log a workout you have done, not one you plan
        Validator::date($workout['workout_date'], 'workout_date');
        Validator::not_in_future($workout['workout_date'], 'workout_date');
        Validator::length($workout['workout_type'], 'workout_type', 2, 50);
        Validator::no_html($workout['workout_type'], 'workout_type');
        if ($this->has_value($workout, 'duration_minutes')) {
            Validator::integer($workout['duration_minutes'], 'duration_minutes', 1, 600);
        }
        if ($this->has_value($workout, 'calories')) {
            Validator::integer($workout['calories'], 'calories', 0, 5000);
        }
        if ($this->has_value($workout, 'notes')) {
            Validator::length($workout['notes'], 'notes', 0, 1000);
            Validator::no_html($workout['notes'], 'notes');
        }
    }

    private function check_user($user_id, $current_user)
    {
        $this->check_user_access($user_id, $current_user);     // 403 before 404: do not reveal which ids exist
        if (!$this->user_dao->get_by_id($user_id)) {
            throw new NotFoundException("User not found.");
        }
    }

    /** "exercises" is not a column: take it out of the workout. null = not sent (keep the rows on update). */
    private function read_exercises(&$workout)
    {
        if (!array_key_exists('exercises', $workout)) {
            return null;
        }
        $exercises = $workout['exercises'];
        unset($workout['exercises']);
        if (!is_array($exercises) || array_values($exercises) !== $exercises) {
            throw new ValidationException("Field 'exercises' must be a list.");
        }
        if (count($exercises) > 30) {
            throw new ValidationException("A workout can have at most 30 exercises.");
        }
        return $exercises;
    }

    /** Every row is checked by WorkoutExerciseService (rules per exercise type); the row number is added to the message. */
    private function save_exercises($workout_id, $exercises)
    {
        foreach ($exercises as $index => $row) {
            if (!is_array($row)) {
                throw new ValidationException("Exercise " . ($index + 1) . " is not valid.");
            }
            $row['workout_id'] = $workout_id;
            try {
                $this->workout_exercise_service->add($row);
            } catch (ValidationException $e) {
                throw new ValidationException("Exercise " . ($index + 1) . ": " . $e->getMessage());
            }
        }
    }

    private function normalize($workout)
    {
        return $this->empty_to_null($workout, ['duration_minutes', 'calories', 'notes']);
    }
}
