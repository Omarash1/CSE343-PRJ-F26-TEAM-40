import { useEffect, useState } from "react";
import { Link } from "react-router";
import { api } from "../api.js";
import "../styles/chat.css";

// TEMPORARY login helper (see ChatPage.jsx): real login uses the cookie instead.
function authHeaders() {
  try {
    const id = localStorage.getItem("testUserId");
    return id ? { "x-user-id": id } : {};
  } catch {
    return {};
  }
}

// All my conversations: /chat
export default function ChatList() {
  const [conversations, setConversations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    api("/chat", { headers: authHeaders() })
      .then((data) => !cancelled && setConversations(data.conversations))
      .catch((err) => !cancelled && setError(err.message))
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <div className="chat">
      <h2 className="chat__title">Messages</h2>

      {loading && <p className="muted">Loading…</p>}
      {error && <p className="error">{error}</p>}
      {!loading && !error && conversations.length === 0 && (
        <p className="muted">No conversations yet. Search for a person and click Message.</p>
      )}

      <ul className="chat__list">
        {conversations.map((c) => (
          <li key={c.userId}>
            <Link to={`/chat/${c.userId}?name=${encodeURIComponent(c.username)}`} className="chat__item">
              <strong>{c.displayName || c.username}</strong>
              <span>{c.lastMessage.text}</span>
              <time>{new Date(c.lastMessage.createdAt).toLocaleDateString()}</time>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
