import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { api } from "../api.js";
import StarRating from "../components/StarRating.jsx";

export default function TitlePage({ token }) {
  const { id } = useParams();
  const [title, setTitle] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [rating, setRating] = useState(0);
  const [text, setText] = useState("");
  const [anonymous, setAnonymous] = useState(false);
  const [formError, setFormError] = useState("");
  const [posting, setPosting] = useState(false);

  async function loadTitle() {
    try {
      const data = await api(`/titles/${id}`);
      setTitle(data); 
      setReviews(data.reviews);
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadTitle();
  }, [id]);

  async function handleSubmit(e) {
    e.preventDefault();
    setFormError("");
    if (rating === 0) return setFormError("Pick a star rating first");
    setPosting(true);
    try {
      await api("/reviews", {
      method: "POST",
     body: JSON.stringify({
    title_id: Number(id),
    rating,
    review: text,
    is_anonymous: anonymous
  })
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
        {title.poster_url && <img src={title.poster_url} alt={title.name} />}
        <div>
          <h1>{title.name}</h1>
          <p className="muted">{title.year} · {title.type}</p>
        </div>
      </div>

      {token ? (
        <form className="review-form card" onSubmit={handleSubmit}>
          <h3>Log your review</h3>
          <StarRating value={rating} onChange={setRating} />
          <textarea rows="4" placeholder="What did you think?" value={text} onChange={(e) => setText(e.target.value)} />
          <label className="check">
            <input type="checkbox" checked={anonymous} onChange={(e) => setAnonymous(e.target.checked)} />
            Post anonymously
          </label>
          {formError && <p className="error">{formError}</p>}
          <button className="btn" disabled={posting}>{posting ? "Posting..." : "Post review"}</button>
        </form>
      ) : (
        <p className="card muted" style={{ marginBottom: 32 }}>
          <Link to="/login" style={{ color: "var(--accent)" }}>Login</Link> to write a review.
        </p>
      )}

      <h3>Reviews ({reviews.length})</h3>
      {reviews.length === 0 && <p className="muted" style={{ marginTop: 12 }}>No reviews yet. Be the first!</p>}
      {reviews.map((r) => (
        <div key={r.id} className="review-item">
          <div className="review-top">
            <span className="review-user">{r.username || "Anonymous"}</span>
            <span className="review-stars">{"★".repeat(r.rating)}{"☆".repeat(5 - r.rating)}</span>
          </div>
          {r.review && <p>{r.review}</p>}
        </div>
      ))}
    </div>
  );
}