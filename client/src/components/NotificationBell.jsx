import { useEffect, useState } from "react";
import { useNavigate } from "react-router";
import { api } from "../api.js";
import { timeAgo } from "../utils/format.js";
import { BellIcon } from "./Icons.jsx";
import { postUrl } from "./PostCard.jsx";
import "../styles/notifications.css";


// The bell in the header: a red count of unread notifications, and a list when clicked.
// Uses Member 5's /api/notifications routes.
function NotificationBell() {
    const navigate = useNavigate();
    const [unread, setUnread] = useState(0);
    const [open, setOpen] = useState(false);
    const [items, setItems] = useState([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");

    // Ask for the unread count now, then every 30 seconds
    useEffect(() => {
        function loadCount() {
            api("/notifications/unread-count")
                .then((data) => setUnread(data.unread))
                .catch(() => {}); // the bell just stays as it is
        }
        loadCount();
        const timer = setInterval(loadCount, 30000);
        return () => clearInterval(timer);
    }, []);

    async function toggle() {
        if (open) {
            setOpen(false);
            return;
        }
        setOpen(true);
        setLoading(true);
        setError("");
        try {
            const data = await api("/notifications?limit=10");
            setItems(data.notifications);
            // Opening the list counts as reading them
            if (unread > 0) {
                await api("/notifications/read", { method: "POST", body: {} });
                setUnread(0);
            }
        } catch (err) {
            setError(err.message);
        }
        setLoading(false);
    }

    // A comment or reply opens its post, a message opens the chat list
    async function openItem(item) {
        setOpen(false);
        if (item.type === "message") {
            navigate("/chat");
            return;
        }
        try {
            const post = await api(`/posts/${item.post}`);
            navigate(postUrl(post) + "#comments");
        } catch {
            setError("That post was deleted.");
            setOpen(true);
        }
    }

    return (
        <div className="bell">
            <button className="bell-btn" onClick={toggle} aria-label={`Notifications, ${unread} unread`} aria-expanded={open}>
                <BellIcon size={20} />
                {unread > 0 && <span className="bell-count">{unread > 9 ? "9+" : unread}</span>}
            </button>

            {open && (
                <div className="bell-menu" onMouseLeave={() => setOpen(false)}>
                    <h3>Notifications</h3>
                    {loading && <p className="muted">Loading...</p>}
                    {error && <p className="error">{error}</p>}
                    {!loading && !error && items.length === 0 && <p className="muted">You're all caught up.</p>}
                    {items.map((item) => (
                        <button key={item.id} className={item.read ? "bell-item" : "bell-item unread"} onClick={() => openItem(item)}>
                            <span>{item.text}</span>
                            <span className="muted">{timeAgo(item.createdAt)}</span>
                        </button>
                    ))}
                </div>
            )}
        </div>
    );
}

export default NotificationBell;
