export async function analyzeReview(reviewId) {
  // STEP 1: SELECT review text FROM reviews WHERE id = $1
  // STEP 2: if no text, mark ai_status='done' and return
  // STEP 3: call Groq with a system prompt that says
  //         "Return ONLY JSON: {"spoiler": boolean, "toxic": boolean}"
  //         use response_format: { type: "json_object" }
  //         (check Groq's docs for a current model name)
  // STEP 4: JSON.parse inside try/catch
  // STEP 5: UPDATE reviews SET is_spoiler, is_toxic, ai_status='done'
  // STEP 6: on any error, set ai_status='failed' and rethrow so pg-boss retries
}