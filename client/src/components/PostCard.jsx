import { useState } from "react";
import { Link, useNavigate } from "react-router";
import { api } from "../api.js";
import { formatCount, timeAgo, domainOf } from "../utils/format.js";
import { UpIcon, DownIcon, CommentIcon, ShareIcon, SaveIcon, MoreIcon, LinkIcon } from "./Icons.jsx";
import "../styles/posts.css";

// The address of a post's own page, like Reddit: /r/gaming/comments/<id>
export function postUrl(post) {
  return `/r/${post.community?.name ?? "unknown"}/comments/${post._id}`;
}

// One post in a list (home feed, community page, saved posts, search results).
// Clicking anywhere on it opens the post page, except on its buttons and links.
function PostCard({ post, showCommunity = true }) {
  const navigate = useNavigate();
  const url = postUrl(post);

  function openPost(e) {
    // Let buttons and links do their own thing
    if (e.target.closest("button, a")) return;
    navigate(url);
  }

  return (
    <article className="post-card" onClick={openPost}>
      <PostMeta post={post} showCommunity={showCommunity} />

      <div className="post-main">
        <div className="post-main-text">
          <Link to={url} className="post-title">{post.title}</Link>

          {post.type === "link" && (
            <a href={post.linkUrl} target="_blank" rel="noreferrer" className="post-domain">
              {domainOf(post.linkUrl)} ↗
            </a>
          )}

          {post.type === "text" && post.body && <p className="post-preview">{post.body}</p>}
        </div>

        {/* Link posts get a small box on the right, like Reddit's link thumbnail */}
        {post.type === "link" && (
          <a href={post.linkUrl} target="_blank" rel="noreferrer" className="post-link-thumb" aria-label="Open link">
            <LinkIcon size={24} />
          </a>
        )}
      </div>

      {post.type === "image" && post.imageUrl && <PostImage src={post.imageUrl} alt={post.title} />}

      <PostActions post={post} url={url} />
    </article>
  );
}

// "r/gaming • 5 hr. ago" (+ "u/name" when the author's username is known)
export function PostMeta({ post, showCommunity = true, showAuthor = !showCommunity }) {
  const name = post.community?.name;
  return (
    <div className="post-meta">
      {showCommunity && name && (
        <Link to={`/r/${name}`} className="post-community">
          <span className="community-avatar">{name[0].toUpperCase()}</span>
          r/{name}
        </Link>
      )}
      {showAuthor && post.author?.username && (
        <span className="post-author">u/{post.author.username}</span>
      )}
      <span className="post-dot">•</span>
      <span className="muted">{timeAgo(post.createdAt)}</span>
      {post.editedAt && <span className="muted">(edited)</span>}
    </div>
  );
}

// An image post's picture: shown whole, on a blurred copy of itself (like Reddit)
export function PostImage({ src, alt }) {
  return (
    <div className="post-image">
      <div className="post-image-blur" style={{ backgroundImage: `url("${src}")` }} />
      <img src={src} alt={alt} loading="lazy" />
    </div>
  );
}

// The row of pill buttons under a post: votes, comments, share, and the "..." menu.
// extraMenuItems(close) lets the post page add Edit / Delete to the menu.
export function PostActions({ post, url, extraMenuItems }) {
  const [copied, setCopied] = useState(false);
  const [saved, setSaved] = useState(Boolean(post.isSaved));
  const [menuOpen, setMenuOpen] = useState(false);
  const [error, setError] = useState("");

  async function share() {
    await navigator.clipboard?.writeText(window.location.origin + url);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  async function toggleSave() {
    setMenuOpen(false);
    setError("");
    try {
      await api(`/posts/${post._id}/save`, { method: saved ? "DELETE" : "POST" });
      setSaved(!saved);
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div className="post-actions">
      {/* Member 3 connects the arrows to their votes API */}
      <div className="pill vote-pill">
        <button className="icon-btn upvote" aria-label="Upvote"><UpIcon /></button>
        <span className="vote-count">{formatCount(post.score)}</span>
        <button className="icon-btn downvote" aria-label="Downvote"><DownIcon /></button>
      </div>

      <Link to={url} className="pill">
        <CommentIcon /> {formatCount(post.commentCount)}
      </Link>

      <button className="pill" onClick={share}>
        <ShareIcon /> {copied ? "Copied!" : "Share"}
      </button>

      <div className="menu-wrap">
        <button className="pill icon-only" aria-label="More options" onClick={() => setMenuOpen(!menuOpen)}>
          <MoreIcon />
        </button>
        {menuOpen && (
          <div className="menu" onMouseLeave={() => setMenuOpen(false)}>
            <button onClick={toggleSave}><SaveIcon /> {saved ? "Remove from saved" : "Save"}</button>
            {extraMenuItems?.(() => setMenuOpen(false))}
          </div>
        )}
      </div>

      {error && <span className="error small">{error}</span>}
    </div>
  );
}

export default PostCard;
