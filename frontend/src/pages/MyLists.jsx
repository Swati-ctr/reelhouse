
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api.js";

export default function MyLists() {
  const [lists, setLists] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [listName, setListName] = useState("");
  const [listDescription, setListDescription] = useState("");
  const [creating, setCreating] = useState(false);
  const [deletingId, setDeletingId] = useState(null);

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

  async function handleCreateList(e) {
    e.preventDefault();

    if (!listName.trim()) return;

    setCreating(true);
    setError("");

    try {
        await api("/lists", {
            method: "POST",
            body: JSON.stringify({
                name: listName.trim(),
                description: listDescription.trim()
            })
        });

        const data = await api("/lists/mine");
        setLists(data);
        setListName("");
        setShowForm(false);
    } catch (err) {
        setError(err.message);
    } finally {
        setCreating(false);
    }
}
      async function handleDeleteList(id, name) {
    const confirmed = window.confirm(
        `Are you sure you want to delete "${name}"?`
    );

    if (!confirmed) return;

    setDeletingId(id);
    setError("");

    try {
        await api(`/lists/${id}`, {
            method: "DELETE"
        });

        setLists((prev) => prev.filter((list) => list.id !== id));
    } catch (err) {
        setError(err.message);
    } finally {
        setDeletingId(null);
    }
}

  if (loading) return <p>Loading your lists...</p>;
  if (error) return <p className="error">{error}</p>;

  
return (
    <div>
        <h1>My Lists</h1>

        <button
            className="btn"
            onClick={() => setShowForm(!showForm)}
        >
            + New List
        </button>

        {showForm && (
            <form onSubmit={handleCreateList}>
                <input
                    type="text"
                    placeholder="Enter list name"
                    value={listName}
                    onChange={(e) => setListName(e.target.value)}
                    required
                  
                />
                <textarea
                   placeholder="Description (optional)"
                   value={listDescription}
                   onChange={(e) => setListDescription(e.target.value)}
                />

                <button className="btn" disabled={creating}>
                    {creating ? "Saving..." : "Save"}
                </button>

                <button
                    type="button"
                    className="btn"
                    onClick={() => {
                        setShowForm(false);
                        setListDescription("");
                        setListName("");
                    }}
                >
                    Cancel
                </button>
            </form>
        )}

        {error && <p className="error">{error}</p>}

        {lists.length === 0 ? (
            <p className="muted">You haven't created any lists yet.</p>
        ) : (
           <div className="grid">
    {lists.map((list) => (
        <div className="card" key={list.id}>
            <Link
                to={`/lists/${list.id}`}
                style={{ color: "inherit", textDecoration: "none" }}
            >
                <h3>{list.name}</h3>
                <p className="muted">
                    {list.description || "No description"}
                </p>
            </Link>

            <button
                className="btn"
                type="button"
                disabled={deletingId === list.id}
                onClick={() => handleDeleteList(list.id, list.name)}
            >
                {deletingId === list.id ? "Deleting..." : "Delete List"}
            </button>
        </div>
    ))}
</div>
        )}
    </div>
);
}