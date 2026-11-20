import "dotenv/config";
import pool from "../db.js";
import { generateEmbedding } from "../embeddings.js";

const result = await pool.query(
    `SELECT id, name, year, overview, genres
     FROM titles
     WHERE type = 'movie'
       AND overview IS NOT NULL
       AND metadata_embedding IS NULL`
);

const movies = result.rows;

console.log("Movies to embed:", movies.length);

for (const movie of movies) {

    const text = `
        Movie: ${movie.name}
        Year: ${movie.year}
        Overview: ${movie.overview}
        Genres: ${(movie.genres || []).join(", ")}
    `;

    console.log("Generating embedding:", movie.name);

    const embedding = await generateEmbedding(text);

     await pool.query(
    `UPDATE titles
     SET metadata_embedding = $1
     WHERE id = $2`,
    [JSON.stringify(embedding), movie.id]
);

console.log("Embedding saved:", movie.name);
}

await pool.end();

console.log("Movie embeddings generated successfully!");