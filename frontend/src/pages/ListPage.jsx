
import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { api } from "../api.js";

export default function ListPage() {
  const { id } = useParams();
  const [list, setList] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    async function loadList() {
      try {
        const data = await api(`/lists/${id}`);
        setList(data);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    }

    loadList();
  }, [id]);

  if (loading) return <p className="muted">Loading list...</p>;
  if (error) return <p className="error">{error}</p>;
  if (!list) return <p>List not found.</p>;

  return (
    <div>
      <Link to="/lists">← Back to My Lists</Link>

      <h1 style={{ marginTop: 20 }}>{list.name}</h1>
      <p className="muted">{list.description || "No description"}</p>

      <h3 style={{ marginTop: 28 }}>Movies & TV Shows</h3>

      {list.titles.length === 0 ? (
        <p className="muted">Nothing added to this list yet.</p>
      ) : (
        <div className="grid">
          {list.titles.map((title) => (
            <Link
              to={`/title/${title.id}`}
              key={title.id}
              className="card"
              style={{ color: "inherit", textDecoration: "none" }}
            >
              {title.poster_url && (
                <img
                  src={title.poster_url}
                  alt={title.name}
                  style={{
                    width: "100%",
                    maxWidth: 180,
                    borderRadius: 8
                  }}
                />
              )}
              <h3>{title.name}</h3>
              <p className="muted">
                {title.year} · {title.type}
              </p>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
