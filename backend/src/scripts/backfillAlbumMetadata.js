
import "dotenv/config";
import pool from "../db.js";

const delay = (ms) =>
    new Promise(resolve => setTimeout(resolve, ms));

async function backfillAlbumMetadata() {
    try {
        const result = await pool.query(
            `SELECT id, external_id, name
             FROM titles
             WHERE type = 'album'
             ORDER BY id`
        );

        const albums = result.rows;

        console.log("Albums to update:", albums.length);

        for (let i = 0; i < albums.length; i++) {
            const album = albums[i];

            try {
                const response = await fetch(
                    `https://musicbrainz.org/ws/2/release-group/${album.external_id}?inc=artists+tags&fmt=json`,
                    {
                        headers: {
                            "User-Agent": `Reelhouse/1.0 (${process.env.MUSICBRAINZ_CONTACT})`
                        }
                    }
                );

                if (!response.ok) {
                    console.log("Could not fetch:", album.name);
                    continue;
                }

                const data = await response.json();

                const artist =
                    data["artist-credit"]?.[0]?.name ?? null;

                const year = data["first-release-date"]
                    ? Number(data["first-release-date"].slice(0, 4))
                    : null;

                const genres = data.tags
                    ? data.tags
                        .filter(tag => tag.count >= 1)
                        .map(tag => tag.name)
                    : [];

                await pool.query(
                    `UPDATE titles
                     SET artist = $1,
                         year = $2,
                         genres = $3
                     WHERE id = $4`,
                    [artist, year, genres, album.id]
                );

                console.log("Updated:", album.name, genres.length, "tags");

            } catch (error) {
                console.log("Failed:", album.name, error.message);
            }

            if (i < albums.length - 1) {
                await delay(1100);
            }
        }

        console.log("Album metadata backfill complete.");

    } catch (error) {
        console.error("Backfill failed:", error);
    } finally {
        await pool.end();
    }
}

backfillAlbumMetadata();
