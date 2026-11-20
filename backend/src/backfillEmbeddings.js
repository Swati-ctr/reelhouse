import "dotenv/config";
import pool from "./db.js";
import { generateEmbedding } from "./embeddings.js";

async function backfillEmbeddings() {
  try {
    const result = await pool.query(`
      SELECT id, review
      FROM reviews
      WHERE embedding IS NULL
        AND is_toxic IS NOT TRUE
        AND is_spoiler IS NOT TRUE
        AND review IS NOT NULL
        AND TRIM(review) <> ''
    `);

    console.log(`Found ${result.rows.length} reviews to process`);

    for (const row of result.rows) {
  const embedding = await generateEmbedding(row.review);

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