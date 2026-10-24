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
          </div>
        </div>
      ))}
    </div>
  );
}