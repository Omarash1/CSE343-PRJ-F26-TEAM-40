import { useState, useEffect } from "react";
import { Link } from "react-router";
import { api } from "../api.js";
import { postUrl } from "./PostCard.jsx";
import { timeAgo } from "../utils/format.js";

// The Comments tab on the profile page
function UserComments({ username }) {
  const [comments, setComments] = useState(null); // null = still loading
  const [error, setError] = useState("");

  useEffect(() => {
    api("/users/" + username + "/comments")
      .then((data) => setComments(data.comments))
      .catch((err) => setError(err.message));
  }, [username]);

  if (error) return <p className="error">{error}</p>;
  if (!comments) return <p className="muted">Loading...</p>;
  if (comments.length === 0) return <p className="muted">u/{username} hasn't commented yet</p>;

  return comments.map((comment) => (
    <div className="user-comment" key={comment._id}>
      <Link to={postUrl(comment.post)}>{comment.post.title}</Link>
      <span className="muted"> in r/{comment.post.community.name} • {timeAgo(comment.createdAt)}</span>
      <p>{comment.body}</p>
    </div>
  ));
}

export default UserComments;
