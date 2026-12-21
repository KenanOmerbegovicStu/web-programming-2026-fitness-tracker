<?php
require_once __DIR__ . '/BaseDao.php';

class PersonalRecordDao extends BaseDao
{
    /** Every record row also contains the exercise name, its type and the owner's name. */
    private const SELECT = "SELECT pr.*, e.exercise_name, c.exercise_type, u.full_name AS user_name
                            FROM personal_records pr
                            JOIN exercises e ON e.id = pr.exercise_id
                            JOIN exercise_categories c ON c.id = e.category_id
                            JOIN users u ON u.id = pr.user_id";

    public function __construct()
    {
        parent::__construct('personal_records', ['user_id', 'exercise_id', 'max_weight_kg', 'reps_achieved', 'duration_seconds', 'distance_km', 'achieved_date', 'notes']);
    }

    /** Admin panel: every record of every user, with the user's name, newest first. */
    public function get_all()
    {
        return $this->query(self::SELECT . " ORDER BY pr.achieved_date DESC, pr.id DESC");
    }

    public function get_by_user($user_id)
    {
        return $this->query(
            self::SELECT . " WHERE pr.user_id = :user_id ORDER BY pr.achieved_date DESC, pr.id DESC",
            ['user_id' => $user_id]
        );
    }

    /**
     * The latest (current) record of one user for one exercise, or null.
     * What counts as "better" depends on the exercise type and is decided in the service (Milestone 3).
     */
    public function get_by_user_and_exercise($user_id, $exercise_id)
    {
        return $this->query_unique(
            self::SELECT . " WHERE pr.user_id = :user_id AND pr.exercise_id = :exercise_id
             ORDER BY pr.achieved_date DESC, pr.id DESC LIMIT 1",
            ['user_id' => $user_id, 'exercise_id' => $exercise_id]
        );
    }

    public function get_recent($user_id, $limit = 3)
    {
        return $this->query(
            self::SELECT . " WHERE pr.user_id = :user_id ORDER BY pr.achieved_date DESC, pr.id DESC LIMIT " . (int) $limit,
            ['user_id' => $user_id]
        );
    }

    /** How many records use an exercise - such an exercise cannot be deleted (FK RESTRICT). */
    public function count_by_exercise($exercise_id)
    {
        $row = $this->query_unique(
            "SELECT COUNT(*) AS total FROM personal_records WHERE exercise_id = :exercise_id",
            ['exercise_id' => $exercise_id]
        );
        return (int) $row['total'];
    }
}
