import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { api } from "../api.js";
import StarRating from "../components/StarRating.jsx";
import Threads from "../components/Threads.jsx";
import Poster from "../components/Poster.jsx";

export default function TitlePage({ token }) {
  const { id } = useParams();

  const [title, setTitle] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [revealedSpoilers, setRevealedSpoilers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [editingReview, setEditingReview] = useState(null);
  const [savingEdit, setSavingEdit] = useState(false);
  const [myLists, setMyLists] = useState([]);
  const [selectedList, setSelectedList] = useState("");
  const [listMessage, setListMessage] = useState("");
  const [addingToList, setAddingToList] = useState(false);

  const [rating, setRating] = useState(0);
  const [text, setText] = useState("");
  const [anonymous, setAnonymous] = useState(false);
  const [formError, setFormError] = useState("");
  const [posting, setPosting] = useState(false);
  const [retryingReview, setRetryingReview] = useState(null);

  async function loadTitle() {
    try {
      const data = await api(`/titles/${id}`);
      console.log("TITLE DATA:", data);
      setTitle(data);
      setReviews(data.reviews);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  async function handleRetry(reviewId) {
    setRetryingReview(reviewId);

    try {
      await api(`/reviews/${reviewId}/retry`, {
        method: "POST",
      });

      await loadTitle();
    } catch (err) {
      setError(err.message);
    } finally {
      setRetryingReview(null);
    }
  }

  useEffect(() => {
    setLoading(true);
    setError("");
    loadTitle();
  }, [id]);

  useEffect(() => {
    if (!token) return;

    async function loadLists() {
      try {
        const data = await api("/lists/mine");
        setMyLists(data);
      } catch (err) {
        setListMessage(err.message);
      }
    }

    loadLists();
  }, [token]);

  async function handleUpdateReview(e) {
    e.preventDefault();
    setSavingEdit(true);

    try {
      await api(`/reviews/${editingReview.id}`, {
        method: "PATCH",
        body: JSON.stringify({
          rating: Number(editingReview.rating),
          review: editingReview.review,
        }),
      });

      await loadTitle();
      setEditingReview(null);
    } catch (err) {
      setError(err.message);
    } finally {
      setSavingEdit(false);
    }
  }

  async function handleDeleteReview(reviewId) {
    if (!window.confirm("Are you sure you want to delete this review?")) {
      return;
    }

    try {
      await api(`/reviews/${reviewId}`, {
        method: "DELETE",
      });

      setReviews((prev) => prev.filter((r) => r.id !== reviewId));
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleAddToList() {
    if (!selectedList) {
      setListMessage("Please select a list first.");
      return;
    }

    setAddingToList(true);
    setListMessage("");

    try {
      await api(`/lists/${selectedList}/items`, {
        method: "POST",
        body: JSON.stringify({
          title_id: Number(id),
        }),
      });

      setListMessage("Added to list successfully!");
    } catch (err) {
      setListMessage(err.message);
    } finally {
      setAddingToList(false);
    }
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setFormError("");

    if (rating === 0) {
      setFormError("Pick a star rating first");
      return;
    }

    setPosting(true);

    try {
      await api("/reviews", {
        method: "POST",
        body: JSON.stringify({
          title_id: Number(id),
          rating,
          review: text,
          is_anonymous: anonymous,
        }),
      });

      setRating(0);
      setText("");
      setAnonymous(false);
      await loadTitle();
    } catch (err) {
      setFormError(err.message);
    } finally {
      setPosting(false);
    }
  }

  if (loading) return <p className="center muted">Loading...</p>;
  if (error) return <p className="error center">{error}</p>;
  if (!title) return <p>Movie not found.</p>;

  return (
    <div>
      <div className="title-head">
        {title.poster_url && <Poster src={title.poster_url} alt={title.name} />}

        <div>
          <h1>{title.name}</h1>
          {title.artist && <p className="muted">{title.artist}</p>}
          <p className="muted">
            {title.year} · {title.type}
          </p>
        </div>
      </div>

      {title.ai_summary && (
        <div className="card" style={{ marginTop: 24, marginBottom: 24 }}>
          <h3>AI Audience Summary</h3>
          <p>{title.ai_summary}</p>
        </div>
      )}

      {/* Add to list */}
      {token && (
        <div className="card" style={{ marginBottom: 24 }}>
          <h3>Add to list</h3>

          {myLists.length === 0 ? (
            <p className="muted">
              You don't have any lists yet. Create one from{" "}
              <Link to="/lists">My Lists</Link>.
            </p>
          ) : (
            <>
              <select
                className="watchlist-select"
                value={selectedList}
                onChange={(e) => setSelectedList(e.target.value)}
              >
                <option value="">Choose a list</option>

                {myLists.map((list) => (
                  <option key={list.id} value={list.id}>
                    {list.name}
                  </option>
                ))}
              </select>

              <button
                className="btn"
                onClick={handleAddToList}
                disabled={addingToList}
                style={{ marginLeft: 8 }}
              >
                {addingToList ? "Adding..." : "Add to list"}
              </button>
            </>
          )}

          {listMessage && <p>{listMessage}</p>}
        </div>
      )}

      {/* Review form */}
      {token ? (
        <form className="review-form card" onSubmit={handleSubmit}>
          <h3>Log your review</h3>

          <StarRating value={rating} onChange={setRating} />

          <textarea
            rows="4"
            placeholder="What did you think?"
            value={text}
            onChange={(e) => setText(e.target.value)}
          />

          <label className="check">
            <input
              type="checkbox"
              checked={anonymous}
              onChange={(e) => setAnonymous(e.target.checked)}
            />
            Post anonymously
          </label>

          {formError && <p className="error">{formError}</p>}

          <button className="btn" disabled={posting}>
            {posting ? "Posting..." : "Post review"}
          </button>
        </form>
      ) : (
        <p className="card muted" style={{ marginBottom: 32 }}>
          <Link to="/login" style={{ color: "var(--accent)" }}>
            Login
          </Link>{" "}
          to write a review.
        </p>
      )}

      {/* Reviews */}
      <h3>Reviews ({reviews.length})</h3>

      {reviews.length === 0 && (
        <p className="muted" style={{ marginTop: 12 }}>
          No reviews yet. Be the first!
        </p>
      )}

      {reviews.map((r) => (
        <div key={r.id} className="review-item">
          <div className="review-top">
            {r.username ? (
              <Link
                to={`/users/${encodeURIComponent(r.username)}`}
                className="review-user"
              >
                {r.username}
              </Link>
            ) : (
              <span className="review-user">Anonymous</span>
            )}

            <span className="review-stars">
              {"★".repeat(r.rating)}
              {"☆".repeat(5 - r.rating)}
            </span>
          </div>
          {r.created_at && (
            <p className="muted" style={{ fontSize: 13, marginTop: 4 }}>
              Posted: {new Date(r.created_at).toLocaleString()}
            </p>
          )}
          <p className="muted" style={{ fontSize: 13, marginTop: 4 }}>
            {r.ai_status === "failed"
              ? "❌ AI analysis failed"
              : r.moderation_status === "pending"
                ? "⏳ AI analysis pending"
                : r.moderation_status === "approved"
                  ? "✅ Approved"
                  : r.moderation_status === "hidden"
                    ? "🚫 Hidden by moderation"
                    : ""}
          </p>

          {r.ai_status === "failed" && (
            <button
              className="btn"
              onClick={() => handleRetry(r.id)}
              disabled={retryingReview === r.id}
            >
              {retryingReview === r.id ? "Retrying..." : "Retry AI Analysis"}
            </button>
          )}

          {r.review &&
            (r.is_spoiler && !revealedSpoilers.includes(r.id) ? (
              <div>
                <p className="muted">⚠️ This review contains spoilers.</p>
                <button
                  className="btn"
                  onClick={() =>
                    setRevealedSpoilers([...revealedSpoilers, r.id])
                  }
                >
                  Reveal spoiler
                </button>
              </div>
            ) : (
              <p>{r.review}</p>
            ))}
          {token && r.username === localStorage.getItem("username") && (
            <div>
              {editingReview?.id === r.id ? (
                <form onSubmit={handleUpdateReview}>
                  <StarRating
                    value={editingReview.rating}
                    onChange={(value) =>
                      setEditingReview({
                        ...editingReview,
                        rating: value,
                      })
                    }
                  />

                  <textarea
                    value={editingReview.review}
                    onChange={(e) =>
                      setEditingReview({
                        ...editingReview,
                        review: e.target.value,
                      })
                    }
                  />

                  <button className="btn" disabled={savingEdit}>
                    {savingEdit ? "Saving..." : "Save changes"}
                  </button>

                  <button
                    type="button"
                    className="btn"
                    onClick={() => setEditingReview(null)}
                  >
                    Cancel
                  </button>
                </form>
              ) : (
                <>
                  <button
                    className="btn"
                    onClick={() =>
                      setEditingReview({
                        id: r.id,
                        rating: r.rating,
                        review: r.review || "",
                      })
                    }
                  >
                    Edit
                  </button>

                  <button
                    className="btn"
                    onClick={() => handleDeleteReview(r.id)}
                  >
                    Delete
                  </button>
                </>
              )}
            </div>
          )}
        </div>
      ))}
      <Threads titleId={id} token={token} />
    </div>
  );
}
