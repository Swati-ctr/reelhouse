import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api.js";

export default function Threads({ titleId, token }) {
  const [threads, setThreads] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [heading, setHeading] = useState("");
  const [body, setBody] = useState("");
  const [anonymous, setAnonymous] = useState(false);
  const [posting, setPosting] = useState(false);

  async function loadThreads() {
    try {
       const data = await api(`/threads/title/${titleId}`);
       setThreads(data);
    } catch (err) {
       setError(err.message)
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadThreads();
  }, [titleId]);


      async function handlePost(e) {
  e.preventDefault();
  setError("");
  setPosting(true);

  try {
    await api("/threads", {
      method: "POST",
      body: JSON.stringify({
        title_id: Number(titleId),
        heading,
        body,
        is_anonymous: anonymous,
      }),
    });

    setHeading("");
    setBody("");
    setAnonymous(false);

    await loadThreads();
  } catch (err) {
    setError(err.message);
  } finally {
    setPosting(false);
  }

  }

  
      async function vote(threadId, value) {
  if (!token) return setError("Login to vote");

  setError("");

  try {
    await api(`/threads/${threadId}/vote`, {
      method: "POST",
      body: JSON.stringify({ value }),
    });

    await loadThreads();
  } catch (err) {
    setError(err.message);
  }
}
   

  return (
    <div style={{ marginTop: 40 }}>
      <h3>Discussion</h3>

      {token ? (
        <form className="thread-form card" onSubmit={handlePost} style={{ marginTop: 12 }}>
          <input placeholder="Start a thread: your hot take..." value={heading} onChange={(e) => setHeading(e.target.value)} required />
          <textarea rows="3" placeholder="Say more (optional)" value={body} onChange={(e) => setBody(e.target.value)} />
          <label className="check">
            <input type="checkbox" checked={anonymous} onChange={(e) => setAnonymous(e.target.checked)} />
            Post anonymously
          </label>
          <button className="btn" disabled={posting}>{posting ? "Posting..." : "Post thread"}</button>
        </form>
      ) : (
        <p className="muted" style={{ margin: "12px 0" }}>
          <Link to="/login" style={{ color: "var(--accent)" }}>Login</Link> to join the discussion.
        </p>
      )}

      {error && <p className="error">{error}</p>}
      {loading && <p className="muted">Loading threads...</p>}
      {!loading && threads.length === 0 && <p className="muted">No threads yet. Start one!</p>}

      {threads.map((t) => (
        <div key={t.id} className="thread">
          <div className="vote-col">
            <button className="vote-btn" onClick={() => vote(t.id, 1)}>▲</button>
            <span className="score">{t.score}</span>
            <button className="vote-btn" onClick={() => vote(t.id, -1)}>▼</button>
          </div>
          <div>
            <h4>{t.heading}</h4>
            {t.body && <p>{t.body}</p>}
            <p className="thread-meta">
              {t.username || "Anonymous"} · {new Date(t.created_at).toLocaleDateString()}
            </p>
          </div>
        </div>
      ))}
    </div>
  );
}