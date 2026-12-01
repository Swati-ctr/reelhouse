import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "../api.js";
import Poster from "../components/Poster.jsx";

export default function Home({ token }) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [tasteQuery, setTasteQuery] = useState("");
  const [tasteResults, setTasteResults] = useState([]);
  const [tasteSearched, setTasteSearched] = useState(false);
  const [tasteLoading, setTasteLoading] = useState(false);
  const [tasteError, setTasteError] = useState("");
  const [askQuestion, setAskQuestion] = useState("");
  const [askAnswer, setAskAnswer] = useState("");
  const [askSources, setAskSources] = useState([]);
  const [askLoading, setAskLoading] = useState(false);
  const [askError, setAskError] = useState("");
  const [searched, setSearched] = useState(false);
  const [mode, setMode] = useState(
    () => sessionStorage.getItem("searchMode") || "movie",
  );
  const navigate = useNavigate();
  const [showPrompt, setShowPrompt] = useState(false);

  function switchMode(newMode) {
    setMode(newMode);
    sessionStorage.setItem("searchMode", newMode);

    setResults([]);
    setSearched(false);
    setError("");

    setTasteQuery("");
    setTasteResults([]);
    setTasteSearched(false);
    setTasteError("");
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

  async function handleTasteSearch(e) {
    e.preventDefault();

    setTasteLoading(true);
    setTasteError("");
    setTasteSearched(false);

    try {
      const data = await api(
        `/search?q=${encodeURIComponent(tasteQuery)}&type=${mode}`,
      );

      setTasteResults(data.results);
      setTasteSearched(true);
    } catch (err) {
      setTasteError(err.message);
    } finally {
      setTasteLoading(false);
    }
  }

  async function openTitle(title) {
    if (!token) return setShowPrompt(true);

    try {
      const url = mode === "movie" ? "/titles/import" : "/titles/import/album";

      const saved = await api(url, {
        method: "POST",
        body: JSON.stringify({
          external_id: title.external_id,
        }),
      });

      navigate(`/title/${saved.id}`);
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleAskReviews(e) {
    e.preventDefault();

    if (!askQuestion.trim()) return;

    setAskLoading(true);
    setAskError("");
    setAskAnswer("");
    setAskSources([]);

    try {
        const data = await api("/search/ask", {
            method: "POST",
            body: JSON.stringify({
                question: askQuestion.trim()
            })
        });

        setAskAnswer(data.answer);
        setAskSources(data.sources || []);
    } catch (err) {
        setAskError(err.message);
    } finally {
        setAskLoading(false);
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
          placeholder={
            mode === "movie"
              ? "Find movies by story, mood or theme..."
              : "Find albums by genre or artist..."
          }
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        <button className="btn">Search</button>
      </form>

      {loading && <p className="center muted">Searching...</p>}

      {error && <p className="error center">{error}</p>}

      {!loading && searched && results.length === 0 && !error && (
        <p className="center muted">
          No {mode === "movie" ? "movies" : "albums"} found. Try another name.
        </p>
      )}

      {!searched && !loading && (
        <p className="center muted">
          Search {mode === "movie" ? "a movie" : "an album"} to log it and see
          what people think.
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

              {m.artist && <span className="muted">{m.artist}</span>}

              <span className="muted">{m.year || "—"}</span>
            </div>
          </div>
        ))}
      </div>

      <section>
        <h2>Discover through Taste</h2>

        <p>Find movies and music albums based on the things you enjoy.</p>

        <form className="search" onSubmit={handleTasteSearch}>
          <input
            placeholder={
              mode === "movie"
                ? "Try: feel-good romantic movies..."
                : "Try: Taylor Swift pop albums..."
            }
            value={tasteQuery}
            onChange={(e) => setTasteQuery(e.target.value)}
          />

          <button className="btn" type="submit" disabled={tasteLoading}>
            {tasteLoading ? "Searching..." : "Discover"}
          </button>
        </form>

        {tasteError && <p className="error center">{tasteError}</p>}

        {tasteLoading && <p className="center muted">Discovering...</p>}

        {!tasteLoading && tasteSearched && tasteResults.length === 0 && (
          <p className="center muted">
            No matching results found. Try another search.
          </p>
        )}

        <div className="grid">
          {tasteResults.map((item) => (
            <div className="poster-card" key={item.id}>
              <Poster src={item.poster_url} alt={item.name} />

              <div className="poster-info">
                <h4>{item.name}</h4>

                <span className="muted">{item.year || "—"}</span>

                {mode === "movie" ? (
                  <>
                    <p>
                      Rating:{" "}
                      {Number(item.total_reviews) > 0
                        ? `${Number(item.average_rating).toFixed(1)}/5`
                        : "Not rated yet"}
                    </p>
                    <span className="muted">{item.total_reviews} reviews</span>
                  </>
                ) : (
                  <>
                    <p>{item.artist}</p>
                    <span className="muted">
                      {item.genres?.join(", ") || "Genre unavailable"}
                    </span>
                  </>
                )}
              </div>
            </div>
          ))}
        </div>
      </section>


      <section>
    <h2>Ask the Reviews</h2>

    <p>
        Ask questions about movies and albums using actual user reviews.
        Include the title in your question.
    </p>

    <form className="search" onSubmit={handleAskReviews}>
        <input
            placeholder="What do people like about Interstellar?"
            value={askQuestion}
            onChange={(e) => setAskQuestion(e.target.value)}
        />

        <button className="btn" disabled={askLoading}>
            {askLoading ? "Thinking..." : "Ask"}
        </button>
    </form>

    {askError && <p className="error">{askError}</p>}

    {askAnswer && (
        <div className="card">
            <h3>Answer</h3>
            <p>{askAnswer}</p>

            
        </div>
    )}
</section>


      {showPrompt && (
        <div className="overlay" onClick={() => setShowPrompt(false)}>
          <div className="card modal" onClick={(e) => e.stopPropagation()}>
            <h3>Login to view this title</h3>
            <p className="muted">
              Create a free account to read and write reviews.
            </p>

            <div style={{ display: "flex", gap: 10, marginTop: 16 }}>
              <button className="btn" onClick={() => navigate("/login")}>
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
