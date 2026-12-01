import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { api } from "../api.js";

export default function Profile() {
  const { username } = useParams();
  const [user, setUser] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const navigate = useNavigate();
  const [editingReview, setEditingReview] = useState(null);
const [savingEdit, setSavingEdit] = useState(false);

  useEffect(() => {
    async function load() {
      setLoading(true);
      setError("");
      try {
        const data = await api(`/users/${username}`);
        setUser(data); 
        setReviews(data.reviews);
      } catch (err) {
       setError(err.message)
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [username]);

  if (loading) return <p className="center muted">Loading...</p>;
  if (error) return <p className="error center">{error}</p>;
  if (!user) return <p className="error center">User not found.</p>;


  async function handleUpdateReview(e) {
    e.preventDefault();
    setSavingEdit(true);

    try {
        await api(`/reviews/${editingReview.id}`, {
            method: "PATCH",
            body: JSON.stringify({
                rating: Number(editingReview.rating),
                review: editingReview.review
            })
        });

        const data = await api(`/users/${username}`);
        setReviews(data.reviews);
        setEditingReview(null);
    } catch (err) {
        setError(err.message);
    } finally {
        setSavingEdit(false);
    }
}

async function handleDeleteReview(reviewId) {
    if (!window.confirm("Delete this review?")) return;

    try {
        await api(`/reviews/${reviewId}`, {
            method: "DELETE"
        });

        setReviews(prev => prev.filter(r => r.id !== reviewId));
    } catch (err) {
        setError(err.message);
    }
}

  return (
    <div>
      <div className="profile-head">
        <h1>{user.username}</h1>
        <p className="muted">{reviews.length} logged</p>
      </div>

      <h3>Diary</h3>
      {reviews.length === 0 && <p className="muted" style={{ marginTop: 12 }}>Nothing logged yet.</p>}
      {reviews.map((r) => (
        <div key={r.id} className="diary-item" onClick={() => navigate(`/title/${r.title_id}`)}>
          {r.poster_url ? <img src={r.poster_url} alt={r.title_name} /> : <div className="no-poster">?</div>}
          <div>
            <h4>{r.title_name}</h4>
            <span className="review-stars">{"★".repeat(r.rating)}{"☆".repeat(5 - r.rating)}</span>
            <p className="diary-date">{new Date(r.created_at).toLocaleDateString()}</p>
            {r.review && <p>{r.review}</p>}

            {username === localStorage.getItem("username") && (
    <div onClick={(e) => e.stopPropagation()}>
        {editingReview?.id === r.id ? (
            <form onSubmit={handleUpdateReview}>
                <select
                    value={editingReview.rating}
                    onChange={(e) =>
                        setEditingReview({
                            ...editingReview,
                            rating: Number(e.target.value)
                        })
                    }
                >
                    {[1, 2, 3, 4, 5].map(n => (
                        <option key={n} value={n}>{n} stars</option>
                    ))}
                </select>

                <textarea
                    value={editingReview.review}
                    onChange={(e) =>
                        setEditingReview({
                            ...editingReview,
                            review: e.target.value
                        })
                    }
                />

                <button disabled={savingEdit}>
                    {savingEdit ? "Saving..." : "Save changes"}
                </button>

                <button
                    type="button"
                    onClick={() => setEditingReview(null)}
                >
                    Cancel
                </button>
            </form>
        ) : (
            <>
                <button 
                type = "button"
                onClick={() => setEditingReview({
                    id: r.id,
                    rating: r.rating,
                    review: r.review || ""
                })}>
                    Edit
                </button>

                <button 
                type = "button"
                onClick={() => handleDeleteReview(r.id)}>
                    Delete
                </button>
            </>
        )}
    </div>
)}
          </div>
        </div>
      ))}
    </div>
  );
}