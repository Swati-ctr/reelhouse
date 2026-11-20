
import express from "express";
import pool from "../db.js";
import optionalAuth from "../middleware/optionalAuth.js";

const router = express.Router();

router.get("/:username",optionalAuth, async (req, res) => {
  const { username } = req.params;

  try {
    const userResult = await pool.query(
      `SELECT username
       FROM users
       WHERE username = $1`,
      [username]
    );

    if (userResult.rows.length === 0) {
      return res.status(404).json({ error: "User not found" });
    }

    const reviewsResult = await pool.query(
      `SELECT
         r.id,
         r.rating,
         r.review,
         r.created_at,
         t.id AS title_id,
         t.name AS title_name,
         t.type AS title_type,
         t.year,
         t.poster_url
       FROM reviews r
       JOIN titles t ON r.title_id = t.id
       WHERE r.user_id = (
         SELECT id FROM users WHERE username = $1
       )
       AND r.is_anonymous = false
       AND (
        r.moderation_status = 'approved'
        OR r.user_id = $2
)
       ORDER BY r.created_at DESC`,
      [username, req.userId || null]
    );

    res.json({
      ...userResult.rows[0],
      reviews: reviewsResult.rows
    });
  } catch (err) {
  console.error("Profile route failed:", err);
  res.status(500).json({ error: "Server error" });
}
});

export default router;
