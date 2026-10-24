import express from "express";
import pool from"../db.js";
import requireAuth from "../middleware/requireAuth.js";

const router = express.Router();

router.post("/",requireAuth,async(req,res)=>{
    try{
        const{ title_id,heading,body,is_anonymous = false} = req.body;

        const titleId = Number(title_id);

        if(
            title_id === undefined ||
            title_id === null ||
            title_id === "" ||
            !Number.isInteger(titleId)
        )
        return res.status(400).json({ error: "title_id must be an integer" });

        if (typeof heading !== "string" || !heading.trim()) {
          return res.status(400).json({ error: "heading is required" });
        }

        if (typeof is_anonymous !== "boolean") {
           return res.status(400).json({ error: "is_anonymous must be a boolean" });
        }

        const result = await pool.query(
         `INSERT INTO threads
            (user_id, title_id, heading, body, is_anonymous)
          VALUES ($1, $2, $3, $4, $5)
          RETURNING *`,
          [req.userId, titleId, heading.trim(), body ?? null, is_anonymous]
         );

         return res.status(201).json(result.rows[0]);
      } catch (error) {
        if (error.code === "23503") {
           return res.status(400).json({ error: "User or title not found" });
           }

           console.error(error);
          return res.status(500).json({ error: "Internal server error" });
        
    }
});

router.get("/title/:titleId" , async(req,res)=>{
    try{
        const { titleId } = req.params;

        if(
            !Number.isInteger(Number(titleId)) ||
             Number(titleId) < 1
        ) {
            return res.status(400).json({
                error: "titleId must be an integer"
            });
        }

        const result = await pool.query(
            `SELECT
            t.id,
            t.title_id,
            t.heading,
            t.body,
            t.is_anonymous,
            t.created_at,
            CASE
            WHEN t.is_anonymous THEN NULL
            ELSE u.username
            END AS username,
                COALESCE(SUM(v.value), 0) AS score
            FROM threads t
            JOIN users u ON u.id = t.user_id
            LEFT JOIN thread_votes v ON v.thread_id = t.id
            WHERE t.title_id = $1
            GROUP BY t.id, u.username
            ORDER BY
            COALESCE(SUM(v.value), 0) /
           POWER(
          (EXTRACT(EPOCH FROM (now() - t.created_at)) / 3600) + 2,
          1.5
         ) DESC`,
            
            [Number(titleId)]
        );

        return res.json(result.rows);
    } catch(error) {
        console.error(error);
        return res.status(500).json({
            error:"Internal server error"
        });
    }
})

router.post("/:id/vote",requireAuth, async(req,res)=>{

    try{
        const threadId =Number(req.params.id);
        const {value } = req.body;

        if(!Number.isInteger(threadId)  || threadId <1){
            return res.status(400).json({error: "Invalid thread ID"});
        }

        const result = await pool.query(
            `INSERT INTO thread_votes (user_id,thread_id,value)
            values ($1, $2, $3)
            ON CONFLICT (user_id, thread_id)
            DO UPDATE SET VALUE = EXCLUDED.value
            RETURNING *`,
            [req.userId,threadId,value]
        );

        return res.json(result.rows[0]);
  } catch (error) {
    if (error.code === "23503") {
      return res.status(404).json({ error: "Thread not found" });
    }

    console.error(error);
    return res.status(500).json({ error: "Internal server error" });

    }
});

router.delete("/:id/vote", requireAuth, async (req, res) => {
  try {
    const threadId = Number(req.params.id);

    if (!Number.isInteger(threadId) || threadId < 1) {
      return res.status(400).json({ error: "Invalid thread ID" });
    }

    const result = await pool.query(
      `DELETE FROM thread_votes
       WHERE user_id = $1 AND thread_id = $2
       RETURNING *`,
      [req.userId, threadId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: "Vote not found" });
    }

    return res.json({ message: "Vote removed successfully" });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
