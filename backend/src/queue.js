import pool from "./db.js";
import { PgBoss} from "pg-boss";
import { analyzeReview } from "./analyzeReview.js";
import { summarizeTitle } from "./summarizeTitle.js";


const boss = new PgBoss(process.env.DATABASE_URL);
boss.on("error", console.error);


export async function startQueue() {
  await boss.start()
  

  await boss.createQueue("analyze-review-failed");

  await boss.createQueue("analyze-review")
  await boss.createQueue("summarize-title");

  await boss.work("summarize-title", async (jobs) => {
  for (const job of jobs) {
    await summarizeTitle(job.data.titleId);
  }
  
});

await boss.work("analyze-review-failed", async (jobs) => {

    for (const job of jobs) {

        const reviewId = job.data.reviewId;

        await pool.query(
            `UPDATE reviews
             SET ai_status = 'failed',
                 moderation_status = 'pending'
             WHERE id = $1`,
            [reviewId]
        );

        console.log("Review permanently failed:", reviewId);
    }
});

  await boss.updateQueue("analyze-review", {
    retryLimit: 3,
    retryDelay: 10,
    retryBackoff: true,
    deadLetter: "analyze-review-failed"
});




   await boss.work("analyze-review", async (jobs) => {
         for (const job of jobs ){
        console.log("Worker received:", job.data.reviewId);

        await analyzeReview(job.data.reviewId);
const result = await pool.query(
  "SELECT title_id FROM reviews WHERE id = $1",
  [job.data.reviewId]
);

if (result.rows.length > 0) {
  await boss.send("summarize-title", {
    titleId: result.rows[0].title_id
  });
}
         }
       })
}


export function enqueueAnalysis(reviewId) {
    return boss.send("analyze-review", { reviewId });
}