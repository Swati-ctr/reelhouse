import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "../api.js";
import Poster from "../components/Poster.jsx";

export default function Home({ token }) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [searched, setSearched] = useState(false);
  const [mode, setMode] = useState("movie");
  const navigate = useNavigate();
  const [showPrompt, setShowPrompt] = useState(false);

  function switchMode(newMode) {
    setMode(newMode);
    setResults([]);
    setSearched(false);
    setError("");
  }

  async function handleSearch(e) {
    e.preventDefault();
    if (!query.trim()) return;

    setLoading(true);
    setError("");
    setResults([]);
    setSearched(false);

    try {
      const url =
        mode === "movie"
          ? `/titles/search?q=${encodeURIComponent(query)}`
          : `/titles/search/albums?q=${encodeURIComponent(query)}`;

      const data = await api(url);
      setResults(data);
      setSearched(true);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  async function openTitle(title) {
    if (!token) return setShowPrompt(true);

    try {
      const url =
        mode === "movie"
          ? "/titles/import"
          : "/titles/import/album";

      const saved = await api(url, {
        method: "POST",
        body: JSON.stringify({
          external_id: title.external_id
        })
      });

      navigate(`/title/${saved.id}`);
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div>
      <div className="toggle">
        <button
          className={mode === "movie" ? "active" : ""}
          onClick={() => switchMode("movie")}
          type="button"
        >
          Movies
        </button>

        <button
          className={mode === "album" ? "active" : ""}
          onClick={() => switchMode("album")}
          type="button"
        >
          Albums
        </button>
      </div>

      <form className="search" onSubmit={handleSearch}>
        <input
          placeholder={`Search for ${mode === "movie" ? "a movie" : "an album"}...`}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        <button className="btn">Search</button>
      </form>

      {loading && (
        <p className="center muted">Searching...</p>
      )}

      {error && (
        <p className="error center">{error}</p>
      )}

      {!loading && searched && results.length === 0 && !error && (
        <p className="center muted">
          No {mode === "movie" ? "movies" : "albums"} found. Try another name.
        </p>
      )}

      {!searched && !loading && (
        <p className="center muted">
          Search {mode === "movie" ? "a movie" : "an album"} to log it and see what people think.
        </p>
      )}

      <div className="grid">
        {results.map((m) => (
          <div
            key={m.external_id}
            className="poster-card"
            onClick={() => openTitle(m)}
          >
            <Poster src={m.poster_url} alt={m.name} />

            <div className="poster-info">
              <h4>{m.name}</h4>

              {m.artist && (
                <span className="muted">{m.artist}</span>
              )}

              <span className="muted">{m.year || "—"}</span>
            </div>
          </div>
        ))}
      </div>

      {showPrompt && (
        <div
          className="overlay"
          onClick={() => setShowPrompt(false)}
        >
          <div
            className="card modal"
            onClick={(e) => e.stopPropagation()}
          >
            <h3>Login to view this title</h3>
            <p className="muted">
              Create a free account to read and write reviews.
            </p>

            <div style={{ display: "flex", gap: 10, marginTop: 16 }}>
              <button
                className="btn"
                onClick={() => navigate("/login")}
              >
                Login
              </button>

              <button
                className="btn btn-ghost"
                onClick={() => navigate("/register")}
              >
                Register
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}