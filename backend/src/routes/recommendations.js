
import express from "express";
import pool from "../db.js";

const router = express.Router();

router.get("/movies", async (req, res) => {
    try {
        const userId = req.userId;


        const result = await pool.query(
            `
            WITH taste AS (
                SELECT AVG(embedding) AS taste_vector
                FROM reviews
                WHERE user_id = $1
                  AND rating >= 4
                  AND moderation_status = 'approved'
                  AND is_toxic IS NOT TRUE
                  AND is_spoiler IS NOT TRUE
                  AND embedding IS NOT NULL
            ),

            movie_vectors AS (
                SELECT
                    t.id,
                    t.name,
                    t.year,t.poster_url,
                    COALESCE(
                        AVG(r.embedding),
                        t.metadata_embedding
                    ) AS movie_vector
                FROM titles t
                LEFT JOIN reviews r
                    ON r.title_id = t.id
                    AND r.moderation_status = 'approved'
                    AND r.is_toxic IS NOT TRUE
                    AND r.is_spoiler IS NOT TRUE
                    AND r.embedding IS NOT NULL
                WHERE t.type = 'movie'

  AND NOT EXISTS (
      SELECT 1
      FROM reviews my_review
      WHERE my_review.title_id = t.id
        AND my_review.user_id = $1
  )

  AND NOT EXISTS (
      SELECT 1
      FROM watched_movies wm
      WHERE wm.title_id = t.id
        AND wm.user_id = $1
  )
                  
                GROUP BY t.id, t.name,t.year,t.poster_url, t.metadata_embedding
            )

            SELECT
                m.id,
                m.name,
                m.year,
                m.poster_url,
                m.movie_vector <=> taste.taste_vector AS distance
            FROM movie_vectors m
            CROSS JOIN taste
            WHERE m.movie_vector IS NOT NULL
              AND taste.taste_vector IS NOT NULL
            ORDER BY distance ASC
            `,
            [userId]
        );

        res.json(result.rows);

    } catch (error) {
        console.error("Movie recommendations error:", error);

        res.status(500).json({
            error: "Could not fetch movie recommendations"
        });
    }
});

router.post("/watched",async(req,res)=>{

    try{
        const userId=req.userId;
        const {titleId} = req.body;

        await pool.query(
            `INSERT INTO watched_movies(user_id,title_id)
            VALUES ($1, $2)
            ON CONFLICT (user_id,title_id) DO NOTHING`,
            [userId,titleId]
        );
         res.json({ message: "Movie marked as watched" });
    }catch (error) {
        console.error("Mark watched error:", error);
        res.status(500).json({
            error: "Could not mark movie as watched"
        });
    }

});

router.get("/albums",async(req,res)=>{
    try{
        const userId = req.userId;

        const result = await pool.query(
            `WITH taste AS (
    SELECT AVG(r.embedding) AS taste_vector
    FROM reviews r
    JOIN titles t ON t.id = r.title_id
    WHERE r.user_id = $1
      AND t.type = 'album'
      AND r.rating >= 4
      AND r.moderation_status = 'approved'
      AND r.is_toxic IS NOT TRUE
      AND r.is_spoiler IS NOT TRUE
      AND r.embedding IS NOT NULL
),

album_vectors AS (
    SELECT
        t.id,
        t.name,
        t.artist,
        t.year,
        t.poster_url,
        COALESCE(AVG(r.embedding), t.metadata_embedding) AS album_vector
    FROM titles t
    LEFT JOIN reviews r
        ON r.title_id = t.id
        AND r.moderation_status = 'approved'
        AND r.is_toxic IS NOT TRUE
        AND r.is_spoiler IS NOT TRUE
        AND r.embedding IS NOT NULL
    WHERE t.type = 'album'
      AND t.metadata_embedding IS NOT NULL
      AND NOT EXISTS (
          SELECT 1
          FROM reviews mine
          WHERE mine.title_id = t.id
            AND mine.user_id = $1
         
)
    GROUP BY t.id
)

SELECT
    a.id,
    a.name,
    a.artist,
    a.year,
    a.poster_url,
    a.album_vector <=> taste.taste_vector AS distance
FROM album_vectors a
CROSS JOIN taste
WHERE taste.taste_vector IS NOT NULL
ORDER BY distance ASC`,
            [userId]
            );
         res.json(result.rows);

    } catch (error) {
        console.error("Album recommendations error:", error);
        res.status(500).json({
            error: "Could not generate album recommendations"
        });
    }
});

export default router;
