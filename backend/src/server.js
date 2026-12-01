import "dotenv/config";
import pool from "./db.js"

import express from "express";
import authRouter from "./routes/auth.js";
import requireAuth from "./middleware/requireAuth.js";
import titlesRouter from "./routes/titles.js";
import cors from "cors";
import { startQueue } from "./queue.js";
import usersRouter from "./routes/users.js";
import listsRouter from "./routes/lists.js";
import threadsRouter from "./routes/threads.js";
import { enqueueAnalysis } from "./queue.js";
import searchRouter from "./routes/search.js";
import recommendationsRouter from "./routes/recommendations.js";
import { connectRedis, clearTasteSearchCache } from "./redis.js";

const app = express();
app.use(cors({
    origin: [
        "http://localhost:5173",
        "https://reelhouse-sooty.vercel.app"
    ]
}));app.use(express.json());
app.use("/users",usersRouter);
app.use("/lists", listsRouter);
app.use("/titles", titlesRouter);
app.use("/auth", authRouter);
app.use("/threads", threadsRouter);
app.use("/search", searchRouter);
app.use("/recommendations", requireAuth, recommendationsRouter);

app.get("/",async(req,res) => {
    try{
        const result = await pool.query("SELECT NOW()");

        res.json({
            message:"API RUNNING!",
            time: result.rows[0].now
        
        });
    }catch(error){
        console.error(error);
        res.status(500).json({error:"Database error"});
    }
    
});

app.get("/reviews" , async(req,res) => {

    try{
    const result = await pool.query(
    "SELECT * FROM reviews WHERE is_toxic = FALSE OR is_toxic IS NULL"
);

    res.status(200).json(result.rows);
    }catch(error){
        console.error(error);
        res.status(500).json({error:"Datbase error"});
    }
});



app.post("/reviews",requireAuth,async(req,res) => {
    try{

        const { title_id, rating, review,is_anonymous} = req.body;

        if (
            !Number.isInteger(title_id) || title_id < 1 ||
            !Number.isInteger(rating) || rating < 1 || rating > 5 ||
            (review !== undefined && review !== null &&
                typeof review !== "string") ||
            (is_anonymous !== undefined &&
                typeof is_anonymous !== "boolean")
) {
            return res.status(400).json({
                error:"Invalid review details"
            });
        }
        const result = await pool.query(
            "INSERT INTO reviews (user_id, title_id, rating, review , is_anonymous) VALUES ($1,$2,$3, $4 , $5) RETURNING *",
            [req.userId,
            title_id,
            rating,
            review ?? null,
            is_anonymous ?? false]
        );

        await clearTasteSearchCache();
        enqueueAnalysis(result.rows[0].id).catch(console.error);

        res.status(201).json(result.rows[0]);
    }catch(error){
        console.error(error);

        if (error.code === "23503") {
        return res.status(400).json({
            error: "User or title does not exist"
        });
    }
        res.status(500).json({
            error:"Database error"
        });
    }

});

app.post("/reviews/:id/retry", requireAuth, async (req, res) => {
    try {
        const id = Number(req.params.id);

        // Only the author can retry their own failed review
        const result = await pool.query(
            `UPDATE reviews
             SET ai_status = 'pending',
                 moderation_status = 'pending'
             WHERE id = $1
               AND user_id = $2
               AND ai_status = 'failed'
             RETURNING id`,
            [id, req.userId]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                error: "Failed review not found"
            });
        }

        await clearTasteSearchCache();

        await enqueueAnalysis(id);

        res.json({
            message: "Review analysis requeued"
        });

    } catch (error) {
        console.error("Retry failed:", error);

        res.status(500).json({
            error: "Could not retry review analysis"
        });
    }
});




app.patch("/reviews/:id", requireAuth, async (req, res) => {
    try {
        const id = Number(req.params.id);
        const { rating, review } = req.body;

        if (!Number.isInteger(id) || id < 1) {
            return res.status(400).json({ error: "Invalid ID" });
        }

        if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
            return res.status(400).json({ error: "Invalid Rating" });
        }

        if (typeof review !== "string") {
            return res.status(400).json({ error: "Invalid review" });
        }

        const result = await pool.query(
            `UPDATE reviews
             SET rating = $1,
                 review = $2,
                 is_spoiler = CASE WHEN reviews.review IS DISTINCT FROM $2 THEN false ELSE is_spoiler END,
                 is_toxic = CASE WHEN reviews.review IS DISTINCT FROM $2 THEN false ELSE is_toxic END,
                 ai_status = CASE WHEN reviews.review IS DISTINCT FROM $2 THEN 'pending' ELSE ai_status END,
                 moderation_status = CASE WHEN reviews.review IS DISTINCT FROM $2 THEN 'pending' ELSE moderation_status END,
                 embedding = CASE WHEN reviews.review IS DISTINCT FROM $2 THEN NULL ELSE embedding END
             WHERE id = $3 AND user_id = $4
             RETURNING *`,
            [rating, review, id, req.userId]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({ error: "Review not found" });
        }

        const updatedReview = result.rows[0];

        await clearTasteSearchCache();

        if (updatedReview.ai_status === "pending") {
            await enqueueAnalysis(updatedReview.id);
        }

        res.status(200).json(updatedReview);

    } catch (error) {
        console.error(error);
        res.status(500).json({ error: "Database failed" });
    }
});



app.delete("/reviews/:id", requireAuth, async (req, res) => {
    try {
        const id = Number(req.params.id);

        if (!Number.isInteger(id) || id < 1) {
            return res.status(400).json({ error: "Invalid ID" });
        }

        const result = await pool.query(
            `DELETE FROM reviews
             WHERE id = $1 AND user_id = $2
             RETURNING *`,
            [id, req.userId]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                error: "Review not found"
            });
        }

        await clearTasteSearchCache();

        res.status(200).json(result.rows[0]);

    } catch (error) {
        console.error(error);
        res.status(500).json({ error: "Failed to delete review" });
    }
});



await connectRedis();

startQueue()
    .then(() => {
        app.listen(process.env.PORT ||3000, () => {
            console.log("server started");
        });
    })
    .catch((error) => {
        console.error("Failed to start job queue:", error);
        process.exit(1);
    
});