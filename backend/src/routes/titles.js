import express from "express";
import pool from "../db.js";
import optionalAuth from "../middleware/optionalAuth.js";
import requireAuth from "../middleware/requireAuth.js";
import redisClient from "../redis.js";
import { titleImportLimiter } from "../middleware/actionlimiters.js";
const router = express.Router();

const cacheEnabled = process.env.CACHE_ENABLED !== "false";

router.get("/search", async (req, res) => {
  try {
    const q = req.query.q;

    if (typeof q !== "string" || q.trim() === "") {
      return res.status(400).json({
        error: "search query is required",
      });
    }

    const cacheKey = `titles:movie:${q.trim().toLowerCase()}`;

    const cachedResults = cacheEnabled ? await redisClient.get(cacheKey) : null;

    if (cachedResults) {
      return res.json(JSON.parse(cachedResults));
    }

    const url = `https://api.themoviedb.org/3/search/movie?api_key=${process.env.TMDB_API_KEY}&query=${encodeURIComponent(q)}`;

    const response = await fetch(url);
    if (!response.ok) {
      return res.status(502).json({ error: "TMDB failed" });
    }

    const data = await response.json();

    const movies = data.results.map((m) => ({
      external_id: String(m.id),
      name: m.title,
      year: m.release_date ? Number(m.release_date.slice(0, 4)) : null,
      poster_url: m.poster_path
        ? `https://image.tmdb.org/t/p/w500${m.poster_path}`
        : null,
    }));

    if (cacheEnabled) {
      await redisClient.setEx(cacheKey, 600, JSON.stringify(movies));
    }

    return res.json(movies);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/search/albums", async (req, res) => {
  try {
    const q = req.query.q;

    if (typeof q !== "string" || q.trim() === "") {
      return res.status(400).json({
        error: "search query is required",
      });
    }

    const cacheKey = `titles:album:${q.trim().toLowerCase()}`;

    const cachedResults = cacheEnabled ? await redisClient.get(cacheKey) : null;

    if (cachedResults) {
      return res.json(JSON.parse(cachedResults));
    }

    const url = `https://musicbrainz.org/ws/2/release-group/?query=${encodeURIComponent(q)}&fmt=json&limit=12`;

    const response = await fetch(url, {
      headers: {
        "User-Agent": `Reelhouse/1.0 (${process.env.MUSICBRAINZ_CONTACT})`,
      },
    });

    if (!response.ok) {
      return res.status(502).json({
        error: "MusicBrainz failed",
      });
    }

    const data = await response.json();

    const albums = data["release-groups"].map((g) => ({
      external_id: g.id,
      name: g.title,
      year: g["first-release-date"]
        ? Number(g["first-release-date"].slice(0, 4))
        : null,
      artist: g["artist-credit"]?.[0]?.name,
      poster_url: `https://coverartarchive.org/release-group/${g.id}/front-250`,
    }));

    if (cacheEnabled) {
      await redisClient.setEx(cacheKey, 600, JSON.stringify(albums));
    }
    return res.json(albums);
  } catch (error) {
    console.error(error);
    return res.status(502).json({
      error: "MusicBrainz request failed",
    });
  }
});

router.post("/import", requireAuth, titleImportLimiter, async (req, res) => {
  try {
    const { external_id } = req.body;

    if (typeof external_id !== "string" || external_id.trim() === "") {
      return res.status(400).json({
        error: "external_id is required",
      });
    }

    const response = await fetch(
      `https://api.themoviedb.org/3/movie/${encodeURIComponent(external_id)}?api_key=${process.env.TMDB_API_KEY}`,
    );

    if (response.status === 404) {
      return res.status(404).json({
        error: "Movie not found",
      });
    }

    if (!response.ok) {
      return res.status(502).json({
        error: "TMDB failed",
      });
    }

    const m = await response.json();

    const name = m.title;
    const year = m.release_date ? Number(m.release_date.slice(0, 4)) : null;
    const poster_url = m.poster_path
      ? `https://image.tmdb.org/t/p/w500${m.poster_path}`
      : null;
    const overview = m.overview || null;

    const genres = m.genres ? m.genres.map((g) => g.name) : [];

    const result = await pool.query(
      `INSERT INTO titles
       (external_id, type, name, year, poster_url, overview, genres)
       VALUES ($1, 'movie', $2, $3, $4, $5, $6)
       ON CONFLICT (type, external_id)
       DO UPDATE SET
       name = EXCLUDED.name,
       year = EXCLUDED.year,
       poster_url = EXCLUDED.poster_url,
       overview = EXCLUDED.overview,
       genres = EXCLUDED.genres
       RETURNING *`,
      [String(m.id), name, year, poster_url, overview, genres],
    );

    return res.status(201).json(result.rows[0]);
  } catch (error) {
    console.error(error);
    return res.status(500).json({
      error: "Internal server error",
    });
  }
});

router.post(
  "/import/album",
  requireAuth,
  titleImportLimiter,
  async (req, res) => {
    try {
      const { external_id } = req.body;

      if (typeof external_id !== "string" || external_id.trim() === "") {
        return res.status(400).json({
          error: "external_id is required",
        });
      }

      const response = await fetch(
        `https://musicbrainz.org/ws/2/release-group/${encodeURIComponent(external_id)}?inc=artists+tags&fmt=json`,
        {
          headers: {
            "User-Agent": `Reelhouse/1.0 (${process.env.MUSICBRAINZ_CONTACT})`,
          },
        },
      );

      if (response.status === 404) {
        return res.status(404).json({
          error: "Album not found",
        });
      }

      if (!response.ok) {
        return res.status(502).json({
          error: "MusicBrainz failed",
        });
      }

      const album = await response.json();

      const name = album.title;
      const artist = album["artist-credit"]?.[0]?.name ?? null;
      const genres = album.tags
        ? album.tags.filter((tag) => tag.count >= 2).map((tag) => tag.name)
        : [];
      const year = album["first-release-date"]
        ? Number(album["first-release-date"].slice(0, 4))
        : null;
      const poster_url = `https://coverartarchive.org/release-group/${album.id}/front-250`;

      const result = await pool.query(
        `INSERT INTO titles (external_id, type, name, year, poster_url, artist,genres)
       VALUES ($1, 'album', $2, $3, $4, $5, $6)
       ON CONFLICT (type, external_id)
       DO UPDATE SET
         name = EXCLUDED.name,
         year = EXCLUDED.year,
         poster_url = EXCLUDED.poster_url,
         artist = EXCLUDED.artist,
         genres = EXCLUDED.genres
       RETURNING *`,
        [album.id, name, year, poster_url, artist, genres],
      );

      return res.status(201).json(result.rows[0]);
    } catch (error) {
      console.error(error);
      return res.status(500).json({
        error: "Internal server error",
      });
    }
  },
);

router.get("/:id", optionalAuth, async (req, res) => {
  try {
    const { id } = req.params;

    const titleResult = await pool.query("SELECT * FROM titles WHERE id = $1", [
      id,
    ]);

    if (titleResult.rows.length === 0) {
      return res.status(404).json({
        error: "Title not found",
      });
    }

    const reviewsResult = await pool.query(
      `SELECT
     reviews.id,
     CASE
       WHEN reviews.is_anonymous AND reviews.user_id IS DISTINCT FROM $2 THEN NULL
       ELSE reviews.user_id
     END AS user_id,
     reviews.title_id,
     reviews.rating,
         reviews.review,
         reviews.is_spoiler,
         reviews.ai_status,
         reviews.moderation_status,
         reviews.is_anonymous,
         reviews.created_at,
         CASE
           WHEN reviews.is_anonymous THEN NULL
           ELSE users.username
         END AS username
       FROM reviews
       JOIN users ON users.id = reviews.user_id
       WHERE reviews.title_id = $1
AND (
    reviews.moderation_status = 'approved'
    OR reviews.user_id = $2
)
ORDER BY reviews.created_at DESC`,
      [id, req.userId ?? null],
    );

    const { metadata_embedding, ...safeTitle } = titleResult.rows[0];

    return res.json({
      ...safeTitle,
      reviews: reviewsResult.rows,
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({
      error: "Internal server error",
    });
  }
});

export default router;
