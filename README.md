# Reelhouse

A movie and music discovery platform where users can explore titles, write reviews, participate in discussions, and discover content through AI-powered search.

**Live Demo:** https://reelhouse-sooty.vercel.app

**Backend API:** https://reelhouse-backend.onrender.com

> Note: The backend is hosted on Render. If the service has been idle, the first request may take additional time to respond.

---

## Screenshots

### Home and Discovery

![Home](docs/screenshots/home.png)

### Movie Search Results

![Search Results](docs/screenshots/search-results.png)

### User Profile and Review History

![Profile](docs/screenshots/profile-reviews.png)

### Ask Reviews

![Ask Reviews](docs/screenshots/ask-reviews.png)

### Discussions and Nested Replies

![Discussions](docs/screenshots/discussions.png)

---

## Features

### Authentication and User Profiles

- User registration and login.
- Password hashing using bcrypt.
- JWT-based authentication.
- Protected API routes.
- User profiles and review history.
- JWT access tokens with 1-hour expiration.
- Token verification via authentication middleware.

### Movie and Music Discovery

- Movie metadata from TMDB.
- Album metadata from MusicBrainz and Cover Art Archive.
- Search for movies and albums.
- Track watched movies.
- Create and manage custom lists.

### Reviews and AI Moderation

- Create, edit, and delete reviews.
- AI-powered spoiler detection using Groq.
- AI-powered toxicity detection.
- Review moderation statuses: `pending`, `approved`, and `hidden`.
- Authors can access their own hidden reviews.
- Background review analysis using pg-boss.
- Automatic retries and a dead-letter queue for failed jobs.

### Discussions

- Create discussion threads for titles.
- Add replies and nested replies.
- AI-based spoiler detection for threads and replies.
- Upvote and downvote replies.
- Hot-ranking support for discussions.

### AI-Powered Search and Recommendations

- Gemini-generated text embeddings.
- Vector similarity search using PostgreSQL pgvector.
- Ask Reviews: generate answers using relevant review content.
- AI-generated title summaries.
- Taste-based discovery and search functionality.

> Semantic search and taste-based discovery are experimental. Search relevance is not consistently accurate yet and requires further improvement.

---

## Tech Stack

| Category        | Technologies                   |
| --------------- | ------------------------------ |
| Frontend        | React, Vite, React Router      |
| Backend         | Node.js, Express.js            |
| Database        | PostgreSQL, pgvector           |
| Database Access | Raw SQL using `pg`             |
| Caching         | Redis                          |
| Background Jobs | pg-boss                        |
| Authentication  | JWT, bcrypt                    |
| AI Moderation   | Groq                           |
| Embeddings      | Gemini                         |
| Movie Metadata  | TMDB                           |
| Music Metadata  | MusicBrainz, Cover Art Archive |
| Load Testing    | k6                             |
| Deployment      | Vercel, Render                 |

---

## System Architecture

```mermaid
flowchart TD
    A[React Frontend] --> B[Express Backend API]
    B --> C[(PostgreSQL)]
    B --> D[(Redis Cache)]
    B --> E[pg-boss Job Queue]
    E --> F[Background Worker]
    F --> G[Groq AI Moderation]
    B --> H[Gemini Embeddings]
    H --> I[pgvector]
    B --> J[TMDB API]
    B --> K[MusicBrainz API]
    B --> L[Cover Art Archive]
```

---

## Key Design Decisions

### 1. PostgreSQL with pgvector

PostgreSQL stores application data, while pgvector stores and searches text embeddings. This allows relational queries and vector similarity search within the same database.

### 2. Raw SQL Instead of an ORM

The project uses the `pg` library and raw SQL queries to maintain control over joins, filtering, constraints, and vector operations.

### 3. Redis Caching

Redis caches frequently requested search results to reduce repeated database work. A `CACHE_ENABLED` environment variable allows caching to be enabled or disabled for performance comparisons.

### 4. Background Processing with pg-boss

Review moderation runs asynchronously instead of blocking review submission. pg-boss provides retries, backoff, and a dead-letter queue for failed jobs.

---

## Review Moderation Workflow

1. A user submits a review.
2. The review is stored with a pending moderation status.
3. A background job is added to the pg-boss queue.
4. A worker sends the review text to Groq for spoiler and toxicity analysis.
5. The moderation result is saved.
6. The review is approved or hidden based on the analysis.
7. Failed jobs are retried. Jobs that exhaust their retries are moved to the `analyze-review-failed` dead-letter queue.

---

## Performance Testing

Performance testing was performed using k6 against the deployed Reelhouse API.

### k6 Load Test

**Endpoints tested:**

- `GET /search?q=interstellar&type=movie` — Movie search
- `GET /titles/search/albums?q=interstellar` — Album search
- `GET /titles/35` — Movie details and reviews

| Metric                |      Result |
| --------------------- | ----------: |
| Virtual Users         |          10 |
| Duration              |    1 minute |
| Total Requests        |         552 |
| Average Response Time |   114.92 ms |
| P95 Response Time     |   261.07 ms |
| Failure Rate          |          0% |
| Checks Passed         | 1288 / 1288 |

**Thresholds:**

- 95th percentile response time below 2 seconds.
- HTTP request failure rate below 1%.

**Outcome:** All three API endpoints passed the tested workload. All 1,288 checks succeeded with zero HTTP request failures.

### Redis ON vs OFF Comparison

Local performance testing was conducted with Redis caching disabled and enabled.

| Metric                | Redis OFF | Redis ON |
| --------------------- | --------: | -------: |
| Average Response Time |   4.93 ms |  2.38 ms |
| P95 Response Time     |   3.34 ms |  3.18 ms |
| Maximum Response Time | 550.91 ms | 94.51 ms |
| Failure Rate          |        0% |       0% |
| Checks Passed         |      100% |     100% |

Redis enabled showed ~52% lower average response time, but this was largely driven by a slow outlier in the Redis-off run (max 550.91 ms vs 94.51 ms). P95 was nearly unchanged (3.34 ms vs 3.18 ms).

The Redis-enabled test used a warmed cache.

These results represent the tested local workload and environment.

---

## Spoiler Detection Evaluation

The spoiler detection system was evaluated using a manually labelled dataset of 100 curated synthetic review examples.

### Evaluation Results

| Metric          | Result |
| --------------- | -----: |
| Dataset Size    |    100 |
| True Positives  |     50 |
| False Positives |      0 |
| False Negatives |      0 |
| True Negatives  |     50 |
| Accuracy        |   100% |
| Precision       |   100% |
| Recall          |   100% |
| F1-score        |   100% |

### Evaluation Details

- Dataset: 100 manually labelled synthetic examples.
- Model: Groq.
- The evaluation script uses the same model, system prompt, JSON response format, and temperature as the application's review analysis implementation.
- The script evaluates predictions independently and does not modify the application database.

**Important:** These metrics represent performance on a curated synthetic test dataset. They should not be interpreted as real-world or production accuracy.

### Reproducing the Evaluation

Detailed instructions are available in [`README-EVALUATION.txt`](README-EVALUATION.txt).

Evaluation files:

- `evaluation/spoiler_dataset.csv`
- `evaluation/spoiler_results.json`
- `backend/evaluation/run-spoiler-eval.js`

Run from the backend directory:

```bash
node evaluation/run-spoiler-eval.js
```

A valid `GROQ_API_KEY` is required.

---

## Local Setup

### Prerequisites

- Node.js
- PostgreSQL
- Redis
- PostgreSQL pgvector extension
- API keys for the required external services

### 1. Clone the Repository

```bash
git clone https://github.com/Swati-ctr/reelhouse.git
cd reelhouse
```

### 2. Set Up the Database

Create a new empty PostgreSQL database:

```bash
createdb reelhouse
```

Ensure the pgvector extension is installed, then import the schema:

```bash
psql -v ON_ERROR_STOP=1 -d reelhouse -f backend/sql/schema.sql
```

> The schema file is intended for a new empty database. Do not import it into an existing production database.

### 3. Configure and Start the Backend

```bash
cd backend
cp .env.example .env
npm install
node src/server.js
```

The backend runs on:

```text
http://localhost:3000
```

Make sure PostgreSQL and Redis are running and configure the required API keys in `backend/.env`.

### 4. Configure and Start the Frontend

Open another terminal from the repository root:

```bash
cd frontend
cp .env.example .env
npm install
```

Set the frontend API URL in `frontend/.env`:

```env
VITE_API_URL=http://localhost:3000
```

Start the frontend:

```bash
npm run dev
```

---

## Environment Variables

### Backend

Configure these variables in `backend/.env`:

| Variable              | Purpose                         |
| --------------------- | ------------------------------- |
| `DATABASE_URL`        | PostgreSQL connection URL       |
| `REDIS_URL`           | Redis connection URL            |
| `JWT_SECRET`          | JWT signing secret              |
| `GROQ_API_KEY`        | Groq API access                 |
| `GEMINI_API_KEY`      | Gemini API access               |
| `TMDB_API_KEY`        | TMDB API access                 |
| `MUSICBRAINZ_CONTACT` | MusicBrainz contact email       |
| `CACHE_ENABLED`       | Enable or disable Redis caching |
| `PORT`                | Backend server port             |

### Frontend

Configure `frontend/.env`:

```env
VITE_API_URL=http://localhost:3000
```

Never commit `.env` files or expose API keys and secrets.

---

## Project Structure

```text
reelhouse/
├── backend/
│   ├── evaluation/
│   ├── sql/
│   │   └── schema.sql
│   └── src/
│       ├── routes/
│       ├── queue.js
│       ├── analyzeReview.js
│       ├── embeddings.js
│       └── server.js
├── frontend/
│   └── src/
│       ├── components/
│       └── pages/
├── docs/
│   └── screenshots/
├── evaluation/
│   ├── spoiler_dataset.csv
│   └── spoiler_results.json
├── k6/
│   └── load-test.js
├── README.md
└── README-EVALUATION.txt
```

---

## Future Improvements

- Improve semantic search relevance and ranking.
- Improve embedding quality and taste-based recommendations.
- Evaluate AI moderation using a larger dataset of real-world reviews.
- Improve recommendation personalization.
- Add email verification.
- Expand performance testing across more API endpoints and workloads.
- Implement refresh-token handling.

---

## Author

**Swati Rani**

GitHub: [Swati-ctr](https://github.com/Swati-ctr)
