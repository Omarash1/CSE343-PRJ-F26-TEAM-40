import { useEffect, useRef, useState } from "react";
import { useParams, useSearchParams } from "react-router";
import { api } from "../api.js";
import "../styles/chat.css";

// TEMPORARY login helper (same idea as Member 2's api.js): until real login is merged,
// the server's fake requireAuth reads the x-user-id header. Real login uses the cookie
// and simply ignores this header.
function authHeaders() {
  try {
    const id = localStorage.getItem("testUserId");
    return id ? { "x-user-id": id } : {};
  } catch {
    return {};
  }
}

async function getMyId() {
  try {
    const data = await api("/auth/me"); // Member 1's route, once merged
    return String(data.user.id);
  } catch {
    try {
      return localStorage.getItem("testUserId");
    } catch {
      return null;
    }
  }
}

// One conversation: /chat/:userId?name=sara
export default function ChatPage() {
  const { userId } = useParams();
  const [searchParams] = useSearchParams();
  const name = searchParams.get("name") || "this user";

  const [myId, setMyId] = useState(null);
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState("");
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const bottomRef = useRef(null);

  useEffect(() => {
    getMyId().then(setMyId);
  }, []);

  // Load the history now, then check for new messages every 3 seconds.
  // (Socket.io will replace this polling later.)
  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setMessages([]);

    async function load(first) {
      try {
        const data = await api(`/chat/${userId}`, { headers: authHeaders() });
        if (cancelled) return;
        setMessages(data.messages);
        setError("");
      } catch (err) {
        if (!cancelled && first) setError(err.message);
      } finally {
        if (!cancelled && first) setLoading(false);
      }
    }

    load(true);
    const timer = setInterval(() => load(false), 3000);
    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, [userId]);

  // keep the newest message in view
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ block: "end" });
  }, [messages.length]);

  async function send(e) {
    e.preventDefault();
    const trimmed = text.trim();
    if (!trimmed || sending) return;
    setSending(true);
    setError("");
    try {
      const message = await api(`/chat/${userId}`, {
        method: "POST",
        headers: authHeaders(),
        body: { text: trimmed },
      });
      setMessages((old) => (old.some((m) => m.id === message.id) ? old : [...old, message]));
      setText("");
    } catch (err) {
      setError(err.message);
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="chat">
      <h2 className="chat__title">Chat with {name}</h2>

      <div className="chat__messages">
        {loading && <p className="muted">Loading…</p>}
        {!loading && messages.length === 0 && !error && (
          <p className="muted">No messages yet. Say hi!</p>
        )}

        {messages.map((m) => (
          <div key={m.id} className={`chat__row ${m.sender === myId ? "chat__row--mine" : ""}`}>
            <div className="chat__bubble">
              <span>{m.text}</span>
              <time>{new Date(m.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</time>
            </div>
          </div>
        ))}
        <div ref={bottomRef} />
      </div>

      {error && <p className="error">{error}</p>}

      <form className="chat__form" onSubmit={send}>
        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Write a message…"
          maxLength={1000}
        />
        <button type="submit" disabled={sending || !text.trim()}>
          {sending ? "Sending…" : "Send"}
        </button>
      </form>
    </div>
  );
}
