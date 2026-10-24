import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "../api.js";

export default function Home({ token }) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [searched, setSearched] = useState(false);
  const navigate = useNavigate();
  const [showPrompt, setShowPrompt] = useState(false);

  async function handleSearch(e) {
    e.preventDefault();
    if (!query.trim()) return;
    setLoading(true);
    setError("");
    try {
      const data = await api(
      `/titles/search?q=${encodeURIComponent(query)}`
 );
setResults(data);
      setSearched(true);
    } catch (err) {
       setError(err.message);    
    } finally {
      setLoading(false);
    }
  }

  async function openTitle(movie) {
    if (!token) return setShowPrompt(true);
    try {
      const saved = await api("/titles/import", {
  method: "POST",
  body: JSON.stringify({
    external_id: movie.external_id
  })
});

navigate(`/title/${saved.id}`);
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div>
      <form className="search" onSubmit={handleSearch}>
        <input placeholder="Search for a movie..." value={query} onChange={(e) => setQuery(e.target.value)} />
        <button className="btn">Search</button>
      </form>

      {loading && <p className="center muted">Searching...</p>}
      {error && <p className="error center">{error}</p>}
      {!loading && searched && results.length === 0 && !error && (
        <p className="center muted">No movies found. Try another name.</p>
      )}
      {!searched && !loading && (
        <p className="center muted">Search a movie to log it and see what people think.</p>
      )}

      <div className="grid">
        {results.map((m) => (
          <div key={m.external_id} className="poster-card" onClick={() => openTitle(m)}>
            {m.poster_url ? <img src={m.poster_url} alt={m.name} /> : <div className="no-poster">No poster</div>}
            <div className="poster-info">
              <h4>{m.name}</h4>
              <span className="muted">{m.year || "—"}</span>
            </div>
          </div>
        ))}
      </div>
      {showPrompt && (
  <div className="overlay" onClick={() => setShowPrompt(false)}>
    <div className="card modal" onClick={(e) => e.stopPropagation()}>
      <h3>Login to view this movie</h3>
      <p className="muted">Create a free account to read and write reviews.</p>
      <div style={{ display: "flex", gap: 10, marginTop: 16 }}>
        <button className="btn" onClick={() => navigate("/login")}>Login</button>
        <button className="btn btn-ghost" onClick={() => navigate("/register")}>Register</button>
      </div>
    </div>
  </div>
)}
    </div>
  );
}