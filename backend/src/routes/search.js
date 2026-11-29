import express from "express";
import pool from "../db.js";
import Groq from "groq-sdk";
import { generateEmbedding } from "../embeddings.js";
import redisClient from "../redis.js";

const groq = new Groq({
  apiKey: process.env.GROQ_API_KEY
});
const router = express.Router();


router.get("/", async (req, res) => {
  try {
    const query = req.query.q;
    const type = req.query.type || "movie";

    if (!query || typeof query !== "string" || !query.trim()) {
      return res.status(400).json({
        error: "Search query is required"
      });
    }

    if (!["movie", "album"].includes(type)) {
      return res.status(400).json({
        error: "Invalid search type"
      });
    }

    const cacheKey = `taste:${type}:${query.trim().toLowerCase()}`;

    const cachedResults = await redisClient.get(cacheKey);

    if (cachedResults) {
    return res.json(JSON.parse(cachedResults));
}

    const embedding = await generateEmbedding(query.trim());

    console.log("Search embedding dimensions:", embedding.length);

    let result;

    if (type === "movie") {

      result = await pool.query(
  `
  SELECT
      t.id,
      t.name,
      t.year,
      t.poster_url,
      t.overview,
      COALESCE(AVG(r.rating), 0) AS average_rating,
      COUNT(r.id) AS total_reviews,
      t.metadata_embedding <=> $1::vector AS distance
      FROM titles t
      LEFT JOIN reviews r
      ON t.id = r.title_id
      AND r.moderation_status = 'approved'
      AND r.is_toxic IS NOT TRUE
      AND r.is_spoiler IS NOT TRUE
      WHERE t.type = 'movie'
      AND t.metadata_embedding IS NOT NULL
      AND t.metadata_embedding <=> $1::vector < 0.42
      GROUP BY t.id
      ORDER BY
      t.metadata_embedding <=> $1::vector ASC,
      COALESCE(AVG(r.rating), 0) DESC
      LIMIT 5
       `,
      [JSON.stringify(embedding)]
      );

      } else {

      result = await pool.query(
  `
      SELECT
      t.id,
      t.name,
      t.year,
      t.poster_url,
      t.artist,
      t.genres,
      t.metadata_embedding <=> $1::vector AS distance
      FROM titles t
      WHERE t.type = 'album'
      AND t.metadata_embedding IS NOT NULL
      AND t.metadata_embedding <=> $1::vector < 0.42
      ORDER BY t.metadata_embedding <=> $1::vector
      LIMIT 20
      `,
     [JSON.stringify(embedding)]
);
    }

    const response = {
  query: query.trim(),
  type,
  results: result.rows
};

await redisClient.setEx(cacheKey, 300, JSON.stringify(response));

return res.json(response);

  } catch (error) {
    console.error("Taste search failed:", error);

    res.status(500).json({
      error: "Search failed"
    });
  }
});


router.post("/ask", async (req, res) => {
  try {
    const question = req.body.question;

    if (!question || typeof question !== "string" || !question.trim()) {
      return res.status(400).json({
        error: "Question is required"
      });
    }

    const embedding = await generateEmbedding(question.trim());


    const titlesResult = await pool.query(
    `SELECT id, name
     FROM titles
     WHERE POSITION(LOWER(name) IN LOWER($1)) > 0`,
    [question]
);



if (titlesResult.rows.length === 0) {
    return res.json({
        answer: "Sorry, I couldn't identify a movie or album title in your question.",
        sources: []
    });
}

const matchedTitle = titlesResult.rows[0];

const result = await pool.query(
    `
    SELECT
        r.id,
        r.review,
        r.rating,
        t.name,
        r.embedding <=> $1::vector AS distance
    FROM reviews r
    JOIN titles t ON r.title_id = t.id
    WHERE r.embedding IS NOT NULL
      AND r.moderation_status = 'approved'
      AND r.is_toxic IS NOT TRUE
      AND r.is_spoiler IS NOT TRUE
      AND r.review IS NOT NULL
      AND TRIM(r.review) <> ''
      AND t.id = $2
      AND r.embedding <=> $1::vector < 0.35
    ORDER BY r.embedding <=> $1::vector
    LIMIT 5
    `,
    [JSON.stringify(embedding), matchedTitle.id]
);

         const reviews = result.rows;


    if (reviews.length === 0) {
      return res.json({
        answer: "Sorry, I couldn't find any reviews to answer your question.",
        sources: []
      });
    }

    const context = reviews.map((review, index) => `
      Review ${index + 1}
      Title: ${review.name}
      Rating: ${review.rating}/5
      Review: ${review.review}
    `).join("\n\n");


    const relevanceCheck = await groq.chat.completions.create({
    model: "openai/gpt-oss-20b",
    messages: [
        {
            role: "system",
            content: `
            You are a relevance checker.

            Decide whether the provided reviews contain information
            that can answer the user's question.

            Return only YES or NO.

            Return YES only if the reviews contain information
            directly relevant to the question.

            Return NO if the reviews do not discuss the requested topic.
            `
        },
        {
            role: "user",
            content: `
            Question: ${question}

            Reviews:
            ${reviews.map(r => r.review).join("\n")}
            `
        }
    ],
    temperature: 0
});

const isRelevant =
    relevanceCheck.choices[0].message.content.trim().toUpperCase();

if (isRelevant!=="YES") {
    return res.json({
        question,
        answer: "Sorry, the available reviews don't contain enough information to answer that question.",
        sources: []
    });
}

    const completion = await groq.chat.completions.create({
      model: "openai/gpt-oss-20b",
      messages: [
        {
          role: "system",
          content: `
            You are Reelhouse's review assistant.

            Answer questions using ONLY the provided reviews.

            Do not use outside knowledge.
            Do not claim that most viewers agree unless the reviews support that conclusion.

            Do not invent opinions or facts.
            If the reviews do not contain enough information
            to answer the question, say so clearly.

            Summarize different opinions fairly.
          `
        },
        {
          role: "user",
          content: `
            Question: ${question}

            Retrieved reviews:
            ${context}
          `
        }
      ]
    });



    const answer = completion.choices[0].message.content;

    res.json({
      question,
      answer,
      sources: reviews
    });

  } catch (error) {
    console.error("Ask reviews failed:", error);

    res.status(500).json({
      error: "Could not answer your question"
    });
  }
});


export default router;