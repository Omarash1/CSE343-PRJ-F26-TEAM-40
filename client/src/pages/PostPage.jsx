import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router";
import { api } from "../api.js";
import { getCurrentUserId } from "../utils/currentUser.js";
import { domainOf } from "../utils/format.js";
import { PostMeta, PostImage, PostActions, postUrl } from "../components/PostCard.jsx";
import { BackIcon, EditIcon, TrashIcon } from "../components/Icons.jsx";
import CommentSection from "../components/CommentSection.jsx";
import SummarizeButton from "../components/SummarizeButton.jsx";
import "../styles/posts.css";

// One post's own page: /r/:name/comments/:postId
// Shows the whole post. Its author can edit (text posts) or delete it.
// Member 3's comments go at the bottom.
function PostPage() {
  const { postId } = useParams();
  const navigate = useNavigate();

  const [post, setPost] = useState(null);
  const [myId, setMyId] = useState(null);
  const [error, setError] = useState("");
  const [editing, setEditing] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    setPost(null);
    setError("");
    api(`/posts/${postId}`).then(setPost).catch((err) => setError(err.message));
    getCurrentUserId().then(setMyId);
  }, [postId]);

  if (error) return <div className="post-page feed-status"><h3>{error}</h3></div>;
  if (!post) return <div className="post-page feed-status"><span className="spinner" /></div>;

  const authorId = String(post.author?._id ?? post.author);
  const isMine = myId && myId === authorId;

  async function deletePost() {
    try {
      await api(`/posts/${post._id}`, { method: "DELETE" });
      navigate(post.community?.name ? `/r/${post.community.name}` : "/"); // back to its community
    } catch (err) {
      setError(err.message);
    }
  }

  // Edit and Delete appear in the "..." menu only for the author.
  // A moderator of the community gets "Remove post" instead (the server sends canModerate).
  const canRemove = !isMine && post.canModerate;
  const ownerMenu = (isMine || canRemove) && !post.isDeleted
    ? (close) => (
        <>
          {isMine && post.type === "text" && (
            <button onClick={() => { close(); setEditing(true); }}><EditIcon /> Edit post</button>
          )}
          <button className="danger" onClick={() => { close(); setConfirmDelete(true); }}>
            <TrashIcon /> {isMine ? "Delete" : "Remove post"}
          </button>
        </>
      )
    : undefined;

  return (
    <div className="post-page">
      <div className="post-page-top">
        <button className="pill icon-only" onClick={() => navigate(-1)} aria-label="Back"><BackIcon /></button>
        <PostMeta post={post} showAuthor />
      </div>

      <h1 className="post-page-title">{post.title}</h1>

      {post.isDeleted ? (
        <div className="deleted-banner">Sorry, this post was deleted by the person who originally posted it.</div>
      ) : (
        <>
          {post.type === "link" && (
            <a href={post.linkUrl} target="_blank" rel="noreferrer" className="post-domain">
              {domainOf(post.linkUrl)} ↗
            </a>
          )}

          {post.type === "image" && post.imageUrl && <PostImage src={post.imageUrl} alt={post.title} />}

          {post.type === "text" && !editing && post.body && <div className="post-body">{post.body}</div>}

          {editing && (
            <EditForm
              post={post}
              onCancel={() => setEditing(false)}
              onSaved={(updated) => { setPost(updated); setEditing(false); }}
            />
          )}

          <SummarizeButton postId={post._id} /> {/* Member 5: AI summary */}

          <PostActions post={post} url={postUrl(post)} extraMenuItems={ownerMenu} />
        </>
      )}

      <section id="comments" className="comments-area">
        <CommentSection postId={post._id} myId={myId} /> {/* Member 3 */}
      </section>

      {confirmDelete && (
        <ConfirmDialog
          title={isMine ? "Delete post?" : "Remove post?"}
          text={isMine ? "Once you delete this post, it can't be restored." : "As a moderator, you are removing this post from the community."}
          confirmLabel={isMine ? "Yes, Delete" : "Yes, Remove"}
          onCancel={() => setConfirmDelete(false)}
          onConfirm={deletePost}
        />
      )}
    </div>
  );
}

// Inline editor for a text post's body (the title can't change, like Reddit)
function EditForm({ post, onCancel, onSaved }) {
  const [body, setBody] = useState(post.body);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  async function save() {
    setSaving(true);
    setError("");
    try {
      const updated = await api(`/posts/${post._id}`, { method: "PATCH", body: { body } });
      onSaved(updated);
    } catch (err) {
      setError(err.message);
      setSaving(false);
    }
  }

  return (
    <div className="edit-form">
      <textarea className="field-box" value={body} onChange={(e) => setBody(e.target.value)} rows={8} autoFocus />
      {error && <p className="error">{error}</p>}
      <div className="form-buttons">
        <button className="pill" onClick={onCancel}>Cancel</button>
        <button className="pill primary" onClick={save} disabled={saving}>{saving ? "Saving..." : "Save"}</button>
      </div>
    </div>
  );
}

// A small popup asking "are you sure?"
function ConfirmDialog({ title, text, confirmLabel, onCancel, onConfirm }) {
  return (
    <div className="dialog-backdrop" onClick={onCancel}>
      <div className="dialog" role="dialog" aria-modal="true" onClick={(e) => e.stopPropagation()}>
        <h2>{title}</h2>
        <p className="muted">{text}</p>
        <div className="form-buttons">
          <button className="pill" onClick={onCancel}>Cancel</button>
          <button className="pill primary" onClick={onConfirm}>{confirmLabel}</button>
        </div>
      </div>
    </div>
  );
}

export default PostPage;
