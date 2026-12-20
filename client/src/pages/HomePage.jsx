import { useEffect, useState } from "react";
import { api } from "../api.js";

// Placeholder home page. It only checks that the frontend can reach the backend.
// Member 2 replaces this with the real feed.
function HomePage() {
  const [health, setHealth] = useState(null);

  useEffect(() => {
    api("/health").then((data) => setHealth(data));
  }, []);

  return (
    <div className="card">
      <h1>Home feed</h1>
      {health && (
        <p className="muted">
          Server: {health.status} · Database: {health.db}
        </p>
      )}
      {!health && <p className="muted">Loading...</p>}
    </div>
  );
}

export default HomePage;
