# Spoiler Evaluation

## Objective

Evaluate the AI-based spoiler detection system using a manually labelled dataset of 100 curated synthetic review examples.

## Prerequisites

- Node.js installed
- A valid `GROQ_API_KEY` in `backend/.env`
- Repository cloned locally
- Backend dependencies installed

## Run the Evaluation

1. Open the VS Code terminal.
2. Navigate to the backend directory:

   ```bash
   cd ~/projects/reelhouse/backend
   ```

3. Install the backend dependencies if they are not already installed:

   ```bash
   npm install
   ```

4. Ensure `backend/.env` contains a valid `GROQ_API_KEY`. Never share or commit your `.env` file.

5. Run the evaluation:

   ```bash
   node evaluation/run-spoiler-eval.js
   ```

6. Review the accuracy, precision, recall, and F1-score printed in the terminal.

Detailed per-example predictions are saved to `evaluation/spoiler_results.json`.

## Dataset

- Dataset location: `evaluation/spoiler_dataset.csv`
- Number of examples: 100
- Examples are synthetic and manually labelled.
- `true_spoiler = true`: The text reveals an important plot event, twist, identity, or ending.
- `true_spoiler = false`: The text discusses acting, pacing, visuals, themes, or general opinions without revealing important plot events.

The existing dataset contains the labels used for the reported evaluation. If you create or modify examples, assign the correct `true_spoiler` label before running the evaluation.

## Evaluation Implementation

The evaluation script uses the same model, system prompt, JSON response format, and temperature as `backend/src/analyzeReview.js`.

The script evaluates predictions independently. It does not connect to or update the Reelhouse database.

## Latest Evaluation Results

| Metric | Result |
|---|---:|
| Dataset size | 100 |
| True Positives | 50 |
| False Positives | 0 |
| False Negatives | 0 |
| True Negatives | 50 |
| Accuracy | 100% |
| Precision | 100% |
| Recall | 100% |
| F1-score | 100% |

These results are measured against the corrected labels in the curated synthetic dataset. They do not establish real-world accuracy.

## Important Note

The dataset consists of curated synthetic examples, not real user reviews. Therefore, the reported metrics represent performance on this test dataset and should not be interpreted as general real-world or production accuracy.