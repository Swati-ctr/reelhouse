import { PgBoss} from "pg-boss";

const boss = new PgBoss(process.env.DATABASE_URL);
boss.on("error", console.error);


export async function startQueue() {
  await boss.start()

  await boss.createQueue("analyze-review")



   await boss.work("analyze-review", async (jobs) => {
         for (const job of jobs ){
            console.log("got job", job.data.reviewId)
         }
       })
}


export function enqueueAnalysis(reviewId) {
  return  boss.send("analyze-review", { reviewId })
}