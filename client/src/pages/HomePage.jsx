import { useEffect, useState } from "react";
import { api } from "../api.js";
import Comment from "../components/Comment.jsx";
import mockComments  from "../mockComments.js";

// Placeholder home page. It only checks that the frontend can reach the backend.
// Member 2 replaces this with the real feed.




function HomePage() {
  const [health, setHealth] = useState(null);
  const [error, setError] = useState("");
  const [comments, setComments] = useState(mockComments);
  
  useEffect(() => {
    api("/health")
    .then((data) => setHealth(data))
    .catch((err) => setError(err.message));
  }, []);
  
  
  function handleReply(parentId, text) {
    const newReply = { id: Date.now(), author: "you", body: text, replies: [] };
    setComments(addReplyToTree(comments, parentId, newReply));
  }
  
  function addReplyToTree(list, parentId, newReply) {
    return list.map((comment) => {
      if (comment.id === parentId) {
        return { ...comment, replies: [...comment.replies, newReply] };
      }
      return { ...comment, replies: addReplyToTree(comment.replies, parentId, newReply) };
    });
  }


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
      {comments.map((comment) => (
        <Comment key={comment.id} comment={comment} onReply={handleReply} />
      ))}
    </div>
  );
}

export default HomePage;
