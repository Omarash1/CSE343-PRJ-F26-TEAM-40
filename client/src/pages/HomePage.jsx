import { useEffect, useState } from "react";
import { api } from "../api.js";
import Comment from "../components/Comment.jsx";
import mockComments  from "../mockComments.js";

// Placeholder home page. It only checks that the frontend can reach the backend.
// Member 2 replaces this with the real feed.
function HomePage() {
  const [health, setHealth] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    api("/health")
      .then((data) => setHealth(data))
      .catch((err) => setError(err.message));
  }, []);

  return (
    <div className="card">
      <h1>Home feed</h1>
      {error && <p className="error">Backend not reachable: {error}</p>}
      {health && (
        <p className="muted">
          Server: {health.status} · Database: {health.db}
        </p>
      )}
      {!health && !error && <p className="muted">Loading...</p>}
      <h2>Comments</h2>
      {mockComments.map((comment) => (
        <Comment key={comment.id} comment={comment} />
      ))}
    </div>
  );
}

export default HomePage;
