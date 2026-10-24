
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api.js";

export default function MyLists() {
  const [lists, setLists] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    async function loadLists() {
      try {
        const data = await api("/lists/mine");
        setLists(data);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    }

    loadLists();
  }, []);

  if (loading) return <p>Loading your lists...</p>;
  if (error) return <p className="error">{error}</p>;

  return (
    <div>
      <h1>My Lists</h1>

      {lists.length === 0 ? (
        <p className="muted">You haven't created any lists yet.</p>
      ) : (
        <div className="grid">
          {lists.map((list) => (
            <Link
              to={`/lists/${list.id}`}
              key={list.id}
              className="card"
              style={{ color: "inherit", textDecoration: "none" }}
            >
              <h3>{list.name}</h3>
              <p className="muted">
                {list.description || "No description"}
              </p>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
