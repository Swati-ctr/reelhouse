import "dotenv/config";
import pool from "./db.js";
import { generateEmbedding } from "./embeddings.js";

async function backfillEmbeddings() {
  try {
    const result = await pool.query(`
      SELECT
        r.id,
        r.review,
        t.name
    FROM reviews r
    JOIN titles t ON r.title_id = t.id
    WHERE r.moderation_status = 'approved'
      AND r.is_toxic IS NOT TRUE
      AND r.is_spoiler IS NOT TRUE
      AND r.review IS NOT NULL
      AND TRIM(r.review) <> ''
    `);

    console.log(`Found ${result.rows.length} reviews to process`);

    for (const row of result.rows) {
  const text = `
    Title: ${row.name}
    Review: ${row.review}
`;

const embedding = await generateEmbedding(text);

  await pool.query(
    `UPDATE reviews
     SET embedding = $1
     WHERE id = $2
       AND embedding IS NULL`,
    [JSON.stringify(embedding), row.id]
  );

  console.log(`Generated embedding for review ${row.id}`);
}
  } catch (error) {
    console.error("Backfill failed:", error);
  } finally {
    await pool.end();
  }
}

backfillEmbeddings();