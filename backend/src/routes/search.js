import express from "express";
import pool from "../db.js";
import { generateEmbedding } from "../embeddings.js";

const router = express.Router();

router.get("/", async (req, res) => {
  try {
    const query = req.query.q;

    if (!query || typeof query !== "string" || !query.trim()) {
      return res.status(400).json({
        error: "Search query is required"
      });
    }

    const embedding = await generateEmbedding(query.trim());

console.log("Search embedding dimensions:", embedding.length);

    const result = await pool.query(
  `
  SELECT
    reviews.id,
    reviews.review,
    reviews.rating,
    titles.name,
    reviews.embedding <=> $1::vector AS distance
  FROM reviews
  JOIN titles ON reviews.title_id = titles.id
  WHERE reviews.embedding IS NOT NULL
    AND reviews.is_toxic IS NOT TRUE
    AND reviews.is_spoiler IS NOT TRUE
    AND reviews.review IS NOT NULL
    AND TRIM(reviews.review) <> ''
  ORDER BY reviews.embedding <=> $1::vector
  LIMIT 5
  `,
  [JSON.stringify(embedding)]
);

res.json({
  query: query.trim(),
  results: result.rows
});

  } catch (error) {
    console.error("Semantic search failed:", error);
    res.status(500).json({
      error: "Search failed"
    });
  }
});

export default router;