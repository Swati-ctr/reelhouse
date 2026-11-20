import "dotenv/config";
import pool from "../db.js";
import { generateEmbedding } from "../embeddings.js";

async function backfillAlbumEmbeddings() {
    try {
        const result = await pool.query(
            `SELECT id, name, artist, year,genres
             FROM titles
             WHERE type = 'album'
             `
        );

        const albums = result.rows;

        console.log("Albums to embed:", albums.length);

        for (const album of albums) {
            const text = `
                Album: ${album.name}
                Artist: ${album.artist || "Unknown"}
                Year: ${album.year || "Unknown"}
                Genres: ${album.genres?.join(", ") || "Unknown"}

            `;

            const embedding = await generateEmbedding(text);

            await pool.query(
                `UPDATE titles
                 SET metadata_embedding = $1
                 WHERE id = $2`,
                [JSON.stringify(embedding), album.id]
            );

            console.log("Embedded:", album.name);
        }

        console.log("Album embedding backfill complete.");
    } catch (error) {
        console.error("Backfill failed:", error);
    } finally {
        await pool.end();
    }
}

backfillAlbumEmbeddings();
