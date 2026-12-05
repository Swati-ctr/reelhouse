import express from "express";
import pool from "../db.js";
import requireAuth from "../middleware/requireAuth.js";
import optionalAuth from "../middleware/optionalAuth.js";

const router = express.Router();

router.post("/", requireAuth, async (req, res) => {
  const { name, description } = req.body;

  if (typeof name !== "string" || !name.trim()) {
    return res.status(400).json({
      error: "List name is required",
    });
  }

  if (name.trim().length > 100) {
    return res.status(400).json({
      error: "List name must not exceed 100 characters",
    });
  }

  if (
    description !== undefined &&
    description !== null &&
    typeof description !== "string"
  ) {
    return res.status(400).json({
      error: "Description must be a string",
    });
  }

  if (typeof description === "string" && description.length > 500) {
    return res.status(400).json({
      error: "Description must not exceed 500 characters",
    });
  }

  try {
    const result = await pool.query(
      `INSERT INTO lists (user_id , name , description)
            VALUES ($1 , $2, $3)
            RETURNING *`,
      [req.userId, name, description || null],
    );

    res.status(201).json(result.rows[0]);
  } catch (error) {
    console.error("Create list failed:", error);
    res.status(500).json({ error: "Server error" });
  }
});

router.post("/:id/items", requireAuth, async (req, res) => {
  const { id } = req.params;
  const { title_id } = req.body;

  if (!Number.isInteger(Number(id)) || Number(id) < 1) {
    return res.status(400).json({ error: "Invalid list ID" });
  }

  if (!Number.isInteger(Number(title_id)) || Number(title_id) < 1) {
    return res.status(400).json({ error: "Invalid title ID" });
  }

  try {
    const list = await pool.query(
      "SELECT id FROM lists WHERE id = $1 AND user_id = $2",
      [id, req.userId],
    );

    if (list.rows.length === 0) {
      return res.status(404).json({ error: "List not found" });
    }

    await pool.query(
      `INSERT INTO list_items (list_id, title_id)
       VALUES ($1, $2)
       ON CONFLICT (list_id, title_id) DO NOTHING`,
      [id, title_id],
    );

    res.status(201).json({ message: "Title added to list" });
  } catch (err) {
    console.error("Add list item failed:", err);
    res.status(500).json({ error: "Server error" });
  }
});

router.get("/mine", requireAuth, async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT id, name, description, created_at
       FROM lists
       WHERE user_id = $1
       ORDER BY created_at DESC`,
      [req.userId],
    );

    res.json(result.rows);
  } catch (err) {
    console.error("Get my lists failed:", err);
    res.status(500).json({ error: "Server error" });
  }
});

router.delete("/:id/items/:titleId", requireAuth, async (req, res) => {
  const { id, titleId } = req.params;

  if (
    !Number.isInteger(Number(id)) ||
    Number(id) < 1 ||
    !Number.isInteger(Number(titleId)) ||
    Number(titleId) < 1
  ) {
    return res.status(400).json({ error: "Invalid list or title ID" });
  }

  try {
    const result = await pool.query(
      `DELETE FROM list_items
       WHERE list_id = $1
       AND title_id = $2
       AND list_id IN (
         SELECT id FROM lists WHERE user_id = $3
       )
       RETURNING *`,
      [id, titleId, req.userId],
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        error: "List or title not found",
      });
    }

    res.json({ message: "Title removed from list" });
  } catch (err) {
    console.error("Remove list item failed:", err);
    res.status(500).json({ error: "Server error" });
  }
});

router.delete("/:id", requireAuth, async (req, res) => {
  const { id } = req.params;

  if (!Number.isInteger(Number(id)) || Number(id) < 1) {
    return res.status(400).json({ error: "Invalid list ID" });
  }

  try {
    const result = await pool.query(
      `DELETE FROM lists
       WHERE id = $1 AND user_id = $2
       RETURNING *`,
      [id, req.userId],
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: "List not found" });
    }

    res.json({ message: "List deleted successfully" });
  } catch (err) {
    console.error("Delete list failed:", err);
    res.status(500).json({ error: "Server error" });
  }
});

router.get("/:id", optionalAuth, async (req, res) => {
  const { id } = req.params;

  try {
    const result = await pool.query(
      `SELECT
     l.id AS list_id,
     l.name AS list_name,
     l.description,
     l.created_at,
     t.id AS title_id,
     t.name AS title_name,
     t.type AS title_type,
     t.year,
     t.poster_url,
     li.added_at,
     (wm.title_id IS NOT NULL) AS is_watched
   FROM lists l
   LEFT JOIN list_items li ON li.list_id = l.id
   LEFT JOIN titles t ON t.id = li.title_id
   LEFT JOIN watched_movies wm
     ON wm.title_id = t.id AND wm.user_id = $2
   WHERE l.id = $1
   ORDER BY li.added_at DESC`,
      [id, req.userId || null],
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: "List not found" });
    }

    const list = {
      id: result.rows[0].list_id,
      name: result.rows[0].list_name,
      description: result.rows[0].description,
      created_at: result.rows[0].created_at,
      titles: result.rows
        .filter((row) => row.title_id !== null)
        .map((row) => ({
          id: row.title_id,
          name: row.title_name,
          type: row.title_type,
          year: row.year,
          poster_url: row.poster_url,
          added_at: row.added_at,
          is_watched: row.is_watched,
        })),
    };

    res.json(list);
  } catch (err) {
    console.error("Get list failed:", err);
    res.status(500).json({ error: "Server error" });
  }
});

export default router;
