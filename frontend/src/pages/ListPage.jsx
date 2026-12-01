
import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { api } from "../api.js";

export default function ListPage() {
    const { id } = useParams();
    const [list, setList] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [markingId, setMarkingId] = useState(null);
    const [message, setMessage] = useState("");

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

    async function handleMarkWatched(title) {
    setMarkingId(title.id);
    setError("");
    setMessage("");

    try {
        await api("/recommendations/watched", {
            method: "POST",
            body: JSON.stringify({ titleId: title.id })
        });

        const isWatchlist = list.name?.toLowerCase().includes("watch");

        if (isWatchlist) {
            await api(`/lists/${list.id}/items/${title.id}`, {
                method: "DELETE"
            });

            setList((prev) => ({
                ...prev,
                titles: prev.titles.filter((t) => t.id !== title.id)
            }));
        }else {
    setList((prev) => ({
        ...prev,
        titles: prev.titles.map((t) =>
            t.id === title.id ? { ...t, is_watched: true } : t
        )
    }));
}

        setMessage(`${title.name} marked as watched.`);
    } catch (err) {
        setError(err.message);
    } finally {
        setMarkingId(null);
    }
}
    if (loading) return <p className="muted">Loading list...</p>;
    if (error && !list) return <p className="error">{error}</p>;
    if (!list) return <p>List not found.</p>;

    const isWatchlist = list.name?.toLowerCase().includes("watch");

    return (
        <div>
            <Link to="/lists">← Back to My Lists</Link>

            <h1 style={{ marginTop: 20 }}>{list.name}</h1>
            <p className="muted">{list.description || "No description"}</p>

            {message && <p className="muted">{message}</p>}
            {error && <p className="error">{error}</p>}

            <h3 style={{ marginTop: 28 }}>Movies & TV Shows</h3>

            {list.titles.length === 0 ? (
                <p className="muted">Nothing added to this list yet.</p>
            ) : (
                <div className="grid">
                    {list.titles.map(title => (
                        <div className="card" key={title.id}>
                            <Link
                                to={`/title/${title.id}`}
                                style={{
                                    color: "inherit",
                                    textDecoration: "none"
                                }}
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

                            {title.type?.toLowerCase() === "movie" && (
                                <button
        className="btn"
        type="button"
        disabled={markingId === title.id || title.is_watched}
        onClick={() => handleMarkWatched(title)}
        style={title.is_watched ? {
            backgroundColor: "#198754",
            color: "white",
            cursor: "default"
        } : {}}
    >
        {markingId === title.id
            ? "Updating..."
            : title.is_watched
                ? "Watched ✓"
                : "Mark as Watched"}
    </button>
)}
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}
