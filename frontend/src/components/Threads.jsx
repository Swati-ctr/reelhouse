import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api.js";

export default function Threads({ titleId, token }) {
  const [threads, setThreads] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [revealedSpoilers, setRevealedSpoilers] = useState([]);
  const [revealedReplies, setRevealedReplies] = useState([]);

  const [heading, setHeading] = useState("");
  const [body, setBody] = useState("");
  const [anonymous, setAnonymous] = useState(false);
  const [posting, setPosting] = useState(false);

  const [replies, setReplies] = useState({});
  const [replyInputs, setReplyInputs] = useState({});
  const [replySpoilers, setReplySpoilers] = useState({});
  const [replying, setReplying] = useState({});
  const [activeReplyTo, setActiveReplyTo] = useState({});

  async function loadReplies(threadId) {
    try {
      const data = await api(`/threads/${threadId}/replies`);

      setReplies((prev) => ({
        ...prev,
        [threadId]: data,
      }));
    } catch (err) {
      console.error("Failed to load replies:", err);
    }
  }

  async function loadThreads() {
    try {
      const data = await api(`/threads/title/${titleId}`);
      setThreads(data);

      await Promise.all(data.map((t) => loadReplies(t.id)));
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    setLoading(true);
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

  async function voteReply(threadId, replyId, value) {
    if (!token) return setError("Login to vote");

    try {
      await api(`/threads/replies/${replyId}/vote`, {
        method: "POST",
        body: JSON.stringify({ value }),
      });

      await loadReplies(threadId);
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleReply(threadId, parentReplyId = null) {
    const key =
      parentReplyId === null
        ? String(threadId)
        : `${threadId}-${parentReplyId}`;

    const replyBody = replyInputs[key]?.trim();

    if (!replyBody || replying[key]) return;

    setReplying((prev) => ({ ...prev, [key]: true }));

    try {
      await api(`/threads/${threadId}/replies`, {
        method: "POST",
        body: JSON.stringify({
          body: replyBody,
          is_spoiler: replySpoilers[key] || false,
          parent_reply_id: parentReplyId,
        }),
      });

      setReplyInputs((prev) => ({ ...prev, [key]: "" }));
      setReplySpoilers((prev) => ({ ...prev, [key]: false }));

      if (parentReplyId !== null) {
        setActiveReplyTo((prev) => ({
          ...prev,
          [`${threadId}-${parentReplyId}`]: false,
        }));
      }

      await loadReplies(threadId);
    } catch (err) {
      console.error("Failed to post reply:", err);
      alert(err.message || "Could not post reply.");
    } finally {
      setReplying((prev) => ({ ...prev, [key]: false }));
    }
  }

  function renderReply(reply, threadId, allReplies, depth = 0) {
    const replyKey = `${threadId}-${reply.id}`;

    const children = allReplies.filter(
      (item) => Number(item.parent_reply_id) === Number(reply.id),
    );

    return (
      <div className="reply-tree-item" key={reply.id}>
        <div className="reply-content">
          <strong>{reply.username}</strong>

          {reply.is_spoiler && !revealedReplies.includes(reply.id) ? (
            <div className="reply-spoiler">
              <p>⚠️ This reply contains spoilers.</p>
              <button
                type="button"
                onClick={() =>
                  setRevealedReplies((prev) => [...prev, reply.id])
                }
              >
                Reveal spoiler
              </button>
            </div>
          ) : (
            <p className="reply-body">{reply.body}</p>
          )}

          <div className="reply-meta">
            <small>{new Date(reply.created_at).toLocaleString()}</small>

            {token && (
              <button
                type="button"
                className="btn reply-action"
                onClick={() => {
                  setActiveReplyTo((prev) => ({
                    ...prev,
                    [replyKey]: !prev[replyKey],
                  }));

                  setReplyInputs((prev) => ({
                    ...prev,
                    [replyKey]: `@${reply.username} `,
                  }));
                }}
              >
                Reply
              </button>
            )}
          </div>

          {activeReplyTo[replyKey] && token && (
            <div className="reply-composer">
              <textarea
                rows="2"
                placeholder={`Reply to ${reply.username}...`}
                value={replyInputs[replyKey] || ""}
                onChange={(e) =>
                  setReplyInputs((prev) => ({
                    ...prev,
                    [replyKey]: e.target.value,
                  }))
                }
              />

              <label className="check">
                <input
                  type="checkbox"
                  checked={replySpoilers[replyKey] || false}
                  onChange={(e) =>
                    setReplySpoilers((prev) => ({
                      ...prev,
                      [replyKey]: e.target.checked,
                    }))
                  }
                />
                Contains spoilers
              </label>

              <button
                type="button"
                className="btn"
                disabled={replying[replyKey] || !replyInputs[replyKey]?.trim()}
                onClick={() => handleReply(threadId, reply.id)}
              >
                {replying[replyKey] ? "Posting..." : "Reply"}
              </button>
            </div>
          )}
        </div>

        <div className="reply-votes">
          <button
            type="button"
            className="reply-vote-btn"
            disabled={!token}
            onClick={() => voteReply(threadId, reply.id, 1)}
            aria-label="Upvote reply"
          >
            ▲
          </button>

          <span>{reply.score ?? 0}</span>

          <button
            type="button"
            className="reply-vote-btn"
            disabled={!token}
            onClick={() => voteReply(threadId, reply.id, -1)}
            aria-label="Downvote reply"
          >
            ▼
          </button>
        </div>

        {children.length > 0 && (
          <div className="reply-children">
            {children.map((child) =>
              renderReply(child, threadId, allReplies, depth + 1),
            )}
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="threads-section">
      <h3>Discussion</h3>

      {token ? (
        <form className="thread-form card" onSubmit={handlePost}>
          <input
            placeholder="Start a thread: your hot take..."
            value={heading}
            onChange={(e) => setHeading(e.target.value)}
            required
          />

          <textarea
            rows="3"
            placeholder="Say more (optional)"
            value={body}
            onChange={(e) => setBody(e.target.value)}
          />

          <label className="check">
            <input
              type="checkbox"
              checked={anonymous}
              onChange={(e) => setAnonymous(e.target.checked)}
            />
            Post anonymously
          </label>

          <button className="btn" disabled={posting}>
            {posting ? "Posting..." : "Post thread"}
          </button>
        </form>
      ) : (
        <p className="muted">
          <Link to="/login">Login</Link> to join the discussion.
        </p>
      )}

      {error && <p className="error">{error}</p>}
      {loading && <p className="muted">Loading threads...</p>}

      {!loading && threads.length === 0 && (
        <p className="muted">No threads yet. Start one!</p>
      )}

      {threads.map((t) => {
        const allReplies = replies[t.id] || [];
        const rootReplies = allReplies.filter(
          (reply) => !reply.parent_reply_id,
        );
        const rootKey = String(t.id);

        return (
          <div key={t.id} className="thread">
            <div className="vote-col">
              <button
                className="vote-btn"
                onClick={() => vote(t.id, 1)}
                disabled={!token}
              >
                ▲
              </button>

              <span className="score">{t.score}</span>

              <button
                className="vote-btn"
                onClick={() => vote(t.id, -1)}
                disabled={!token}
              >
                ▼
              </button>
            </div>

            <div className="thread-main">
              {t.is_spoiler && !revealedSpoilers.includes(t.id) ? (
                <div>
                  <p className="muted">⚠️ This thread contains spoilers.</p>
                  <button
                    className="btn"
                    onClick={() =>
                      setRevealedSpoilers((prev) => [...prev, t.id])
                    }
                  >
                    Reveal spoiler
                  </button>
                </div>
              ) : (
                <>
                  <h4>{t.heading}</h4>
                  {t.body && <p>{t.body}</p>}
                </>
              )}

              <p className="thread-meta">
                {t.username || "Anonymous"} ·{" "}
                {new Date(t.created_at).toLocaleDateString()}
              </p>

              <div className="thread-replies">
                <h4>Replies ({allReplies.length})</h4>

                {token && (
                  <div className="reply-composer">
                    <textarea
                      rows="2"
                      placeholder="Write a reply..."
                      value={replyInputs[rootKey] || ""}
                      onChange={(e) =>
                        setReplyInputs((prev) => ({
                          ...prev,
                          [rootKey]: e.target.value,
                        }))
                      }
                    />

                    <label className="check">
                      <input
                        type="checkbox"
                        checked={replySpoilers[rootKey] || false}
                        onChange={(e) =>
                          setReplySpoilers((prev) => ({
                            ...prev,
                            [rootKey]: e.target.checked,
                          }))
                        }
                      />
                      Contains spoilers
                    </label>

                    <button
                      type="button"
                      className="btn"
                      disabled={
                        replying[rootKey] || !replyInputs[rootKey]?.trim()
                      }
                      onClick={() => handleReply(t.id)}
                    >
                      {replying[rootKey] ? "Posting..." : "Reply"}
                    </button>
                  </div>
                )}

                <div className="reply-list">
                  {rootReplies.map((reply) =>
                    renderReply(reply, t.id, allReplies),
                  )}
                </div>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
/*import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api.js";

export default function Threads({ titleId, token }) {
  const [threads, setThreads] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [revealedSpoilers, setRevealedSpoilers] = useState([]);
  const [heading, setHeading] = useState("");
  const [body, setBody] = useState("");
  const [anonymous, setAnonymous] = useState(false);
  const [posting, setPosting] = useState(false);
  const [replies, setReplies] = useState({});
  const [replyInputs, setReplyInputs] = useState({});
  const [replying, setReplying] = useState({});
  const [revealedReplies, setRevealedReplies] = useState([]);
  const [replySpoilers, setReplySpoilers] = useState({});
  const [activeReplyTo, setActiveReplyTo] = useState({});

  async function loadThreads() {
    try {
      const data = await api(`/threads/title/${titleId}`);

      setThreads(data);

      await Promise.all(data.map((t) => loadReplies(t.id)));
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }
  async function loadReplies(threadId) {
    try {
      const data = await api(`/threads/${threadId}/replies`);
      setReplies((prev) => ({
        ...prev,
        [threadId]: data,
      }));
    } catch (error) {
      console.error("Failed to load replies:", error);
    }
  }

  async function handleReply(threadId, parentReplyId = null) {
    const key = parentReplyId
      ? `${threadId}-${parentReplyId}`
      : String(threadId);

    const replyBody = replyInputs[key]?.trim();

    if (!replyBody || replying[key]) return;

    setReplying((prev) => ({ ...prev, [key]: true }));

    try {
      await api(`/threads/${threadId}/replies`, {
        method: "POST",
        body: JSON.stringify({
          body: replyBody,
          is_spoiler: replySpoilers[key] || false,
          parent_reply_id: parentReplyId,
        }),
      });

      setReplyInputs((prev) => ({ ...prev, [key]: "" }));
      setReplySpoilers((prev) => ({ ...prev, [key]: false }));
      setActiveReplyTo((prev) => ({ ...prev, [threadId]: null }));

      await loadReplies(threadId);
    } catch (error) {
      console.error("Failed to post reply:", error);
      alert(error.message || "Could not post reply.");
    } finally {
      setReplying((prev) => ({ ...prev, [key]: false }));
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

  async function voteReply(threadId, replyId, value) {
    if (!token) return setError("Login to vote");

    try {
      await api(`/threads/replies/${replyId}/vote`, {
        method: "POST",
        body: JSON.stringify({ value }),
      });

      await loadReplies(threadId);
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div style={{ marginTop: 40 }}>
      <h3>Discussion</h3>

      {token ? (
        <form
          className="thread-form card"
          onSubmit={handlePost}
          style={{ marginTop: 12 }}
        >
          <input
            placeholder="Start a thread: your hot take..."
            value={heading}
            onChange={(e) => setHeading(e.target.value)}
            required
          />
          <textarea
            rows="3"
            placeholder="Say more (optional)"
            value={body}
            onChange={(e) => setBody(e.target.value)}
          />
          <label className="check">
            <input
              type="checkbox"
              checked={anonymous}
              onChange={(e) => setAnonymous(e.target.checked)}
            />
            Post anonymously
          </label>
          <button className="btn" disabled={posting}>
            {posting ? "Posting..." : "Post thread"}
          </button>
        </form>
      ) : (
        <p className="muted" style={{ margin: "12px 0" }}>
          <Link to="/login" style={{ color: "var(--accent)" }}>
            Login
          </Link>{" "}
          to join the discussion.
        </p>
      )}

      {error && <p className="error">{error}</p>}
      {loading && <p className="muted">Loading threads...</p>}
      {!loading && threads.length === 0 && (
        <p className="muted">No threads yet. Start one!</p>
      )}

      {threads.map((t) => (
        <div key={t.id} className="thread">
          <div className="vote-col">
            <button className="vote-btn" onClick={() => vote(t.id, 1)}>
              ▲
            </button>
            <span className="score">{t.score}</span>
            <button className="vote-btn" onClick={() => vote(t.id, -1)}>
              ▼
            </button>
          </div>
          <div>
            {t.is_spoiler && !revealedSpoilers.includes(t.id) ? (
              <div>
                <p className="muted">⚠️ This thread contains spoilers.</p>
                <button
                  className="btn"
                  onClick={() =>
                    setRevealedSpoilers([...revealedSpoilers, t.id])
                  }
                >
                  Reveal spoiler
                </button>
              </div>
            ) : (
              <>
                <h4>{t.heading}</h4>
                {t.body && <p>{t.body}</p>}
              </>
            )}

            <p className="thread-meta">
              {t.username || "Anonymous"} ·{" "}
              {new Date(t.created_at).toLocaleDateString()}
            </p>

            <div className="thread-replies">
              <h4>Replies ({replies[t.id]?.length || 0})</h4>

              {token && (
                <div className="reply-input">
                  <input
                    type="text"
                    placeholder="Write a reply..."
                    value={replyInputs[String(t.id)] || ""}
                    onChange={(e) =>
                      setReplyInputs((prev) => ({
                        ...prev,
                        [String(t.id)]: e.target.value,
                      }))
                    }
                  />

                  <label className="check">
                    <input
                      type="checkbox"
                      checked={replySpoilers[String(t.id)] || false}
                      onChange={(e) =>
                        setReplySpoilers((prev) => ({
                          ...prev,
                          [String(t.id)]: e.target.checked,
                        }))
                      }
                    />
                    Contains spoilers
                  </label>

                  <button
                    type="button"
                    onClick={() => handleReply(t.id)}
                    disabled={
                      replying[String(t.id)] ||
                      !replyInputs[String(t.id)]?.trim()
                    }
                  >
                    {replying[String(t.id)] ? "Posting..." : "Reply"}
                  </button>
                </div>
              )}

              {(replies[t.id] || [])
                .filter((reply) => !reply.parent_reply_id)
                .map((reply) => {
                  const replyKey = `${t.id}-${reply.id}`;

                  const childReplies = (replies[t.id] || []).filter(
                    (child) =>
                      Number(child.parent_reply_id) === Number(reply.id),
                  );

                  return (
                    <div key={reply.id} className="thread-reply">
                      <div className="vote-col">
                        <button
                          className="vote-btn"
                          onClick={() => voteReply(t.id, reply.id, 1)}
                        >
                          ▲
                        </button>
                        <span className="score">{reply.score}</span>
                        <button
                          className="vote-btn"
                          onClick={() => voteReply(t.id, reply.id, -1)}
                        >
                          ▼
                        </button>
                      </div>

                      <div>
                        <strong>{reply.username}</strong>

                        {reply.is_spoiler &&
                        !revealedReplies.includes(reply.id) ? (
                          <div>
                            <p>⚠️ This reply contains spoilers.</p>
                            <button
                              type="button"
                              onClick={() =>
                                setRevealedReplies((prev) => [
                                  ...prev,
                                  reply.id,
                                ])
                              }
                            >
                              Reveal spoiler
                            </button>
                          </div>
                        ) : (
                          <p>{reply.body}</p>
                        )}

                        <small>
                          {new Date(reply.created_at).toLocaleString()}
                        </small>

                        {token && (
                          <button
                            type="button"
                            className="btn"
                            onClick={() => {
                              setActiveReplyTo((prev) => ({
                                ...prev,
                                [t.id]:
                                  prev[t.id] === reply.id ? null : reply.id,
                              }));

                              setReplyInputs((prev) => ({
                                ...prev,
                                [replyKey]: `@${reply.username} `,
                              }));
                            }}
                          >
                            Reply
                          </button>
                        )}

                        {activeReplyTo[t.id] === reply.id && (
                          <div className="reply-input">
                            <input
                              value={replyInputs[replyKey] || ""}
                              onChange={(e) =>
                                setReplyInputs((prev) => ({
                                  ...prev,
                                  [replyKey]: e.target.value,
                                }))
                              }
                              placeholder={`Reply to ${reply.username}...`}
                            />

                            <label className="check">
                              <input
                                type="checkbox"
                                checked={replySpoilers[replyKey] || false}
                                onChange={(e) =>
                                  setReplySpoilers((prev) => ({
                                    ...prev,
                                    [replyKey]: e.target.checked,
                                  }))
                                }
                              />
                              Contains spoilers
                            </label>

                            <button
                              type="button"
                              onClick={() => handleReply(t.id, reply.id)}
                              disabled={
                                replying[replyKey] ||
                                !replyInputs[replyKey]?.trim()
                              }
                            >
                              {replying[replyKey] ? "Posting..." : "Reply"}
                            </button>
                          </div>
                        )}

                        {childReplies.map((child) => (
                          <div key={child.id} className="thread-reply">
                            <div className="vote-col">
                              <button
                                className="vote-btn"
                                onClick={() => voteReply(t.id, child.id, 1)}
                              >
                                ▲
                              </button>
                              <span className="score">{child.score}</span>
                              <button
                                className="vote-btn"
                                onClick={() => voteReply(t.id, child.id, -1)}
                              >
                                ▼
                              </button>
                            </div>

                            <div>
                              <strong>{child.username}</strong>

                              {child.is_spoiler &&
                              !revealedReplies.includes(child.id) ? (
                                <div>
                                  <p>⚠️ This reply contains spoilers.</p>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setRevealedReplies((prev) => [
                                        ...prev,
                                        child.id,
                                      ])
                                    }
                                  >
                                    Reveal spoiler
                                  </button>
                                </div>
                              ) : (
                                <p>{child.body}</p>
                              )}

                              <small>
                                {new Date(child.created_at).toLocaleString()}
                              </small>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  );
                })}
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
*/
