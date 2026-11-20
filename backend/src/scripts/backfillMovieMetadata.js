import "dotenv/config";
import pool from "../db.js";

const result = await pool.query(
    `SELECT id, external_id
     FROM titles
     WHERE type = 'movie'
       AND overview IS NULL`
);

const movies = result.rows;

console.log("Movies to update:", movies.length);

for (const movie of movies) {
    const response = await fetch(
        `https://api.themoviedb.org/3/movie/${movie.external_id}?api_key=${process.env.TMDB_API_KEY}`
    );

    if (!response.ok) {
        console.log("Could not fetch:", movie.external_id);
        continue;
    }

    const data = await response.json();

    console.log("Fetched:", data.title);

    const overview = data.overview || null;

    const genres = data.genres
    ? data.genres.map((g) => g.name)
    : [];

    await pool.query(
    `UPDATE titles
     SET overview = $1,
         genres = $2
     WHERE id = $3`,
    [overview, genres, movie.id]
);

console.log("Updated:", data.title);
}

await pool.end();

console.log("Movie metadata backfill complete!");