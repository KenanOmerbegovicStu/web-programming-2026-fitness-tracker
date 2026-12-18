<?php
require_once __DIR__ . '/BaseDao.php';

class WorkoutExerciseDao extends BaseDao
{
    public function __construct()
    {
        parent::__construct('workout_exercises', ['workout_id', 'exercise_id', 'sets', 'reps', 'weight_kg', 'duration_seconds', 'distance_km', 'notes']);
    }

    /** All exercises of one workout, with name, type (which columns are used) and muscle group. */
    public function get_by_workout($workout_id)
    {
        return $this->query(
            "SELECT we.*, e.exercise_name, c.exercise_type, e.muscle_group
             FROM workout_exercises we
             JOIN exercises e ON e.id = we.exercise_id
             JOIN exercise_categories c ON c.id = e.category_id
             WHERE we.workout_id = :workout_id
             ORDER BY we.id",
            ['workout_id' => $workout_id]
        );
    }

    /** Editing a workout replaces its exercise rows: the old rows are deleted first (inside a transaction). */
    public function delete_by_workout($workout_id)
    {
        return $this->execute("DELETE FROM workout_exercises WHERE workout_id = :workout_id", ['workout_id' => $workout_id]);
    }

    /**
     * Progress chart: one point per workout in which the user did this exercise, oldest first.
     * Several rows of the same exercise in one workout are combined (heaviest weight, most reps, longest time / distance).
     */
    public function get_progress($user_id, $exercise_id)
    {
        return $this->query(
            "SELECT w.workout_date,
                    MAX(we.weight_kg) AS weight_kg,
                    MAX(we.reps) AS reps,
                    MAX(we.duration_seconds) AS duration_seconds,
                    MAX(we.distance_km) AS distance_km
             FROM workout_exercises we
             JOIN workouts w ON w.id = we.workout_id
             WHERE w.user_id = :user_id AND we.exercise_id = :exercise_id
             GROUP BY w.id, w.workout_date
             ORDER BY w.workout_date, w.id",
            ['user_id' => $user_id, 'exercise_id' => $exercise_id]
        );
    }

    /** How many logged sets use an exercise - such an exercise cannot be deleted (FK RESTRICT). */
    public function count_by_exercise($exercise_id)
    {
        $row = $this->query_unique(
            "SELECT COUNT(*) AS total FROM workout_exercises WHERE exercise_id = :exercise_id",
            ['exercise_id' => $exercise_id]
        );
        return (int) $row['total'];
    }
}
