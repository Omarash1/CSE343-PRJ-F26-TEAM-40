import "./Comment.css"
import { useRef, useState } from "react";
import { timeAgo } from "../utils/format.js";


// One comment and, inside it, all its replies.
// It renders <Comment> again for each reply (recursion), so any depth works.
function Comment(props) {
    const comment = props.comment;
    const [collapsed, setCollapsed] = useState(false);
    const [replying, setReplying] = useState(false);
    const [text, setText] = useState("");
    const [editing, setEditing] = useState(false);
    const [editText, setEditText] = useState("");
    const [error, setError] = useState("");
    const [sending, setSending] = useState(false); // true while a reply or an edit is being sent
    const replyId = useRef(crypto.randomUUID());    // idempotency key for the reply being written

    const isVisible = !comment.isDeleted && !comment.isRemoved;
    const isMine = isVisible && comment.author && comment.author._id === props.myId;
    const canRemove = isVisible && !isMine && props.canModerate;

    // The parent (CommentSection) talks to the server. If it fails, we show the error here.
    async function run(action) {
        setError("");
        try {
            await action();
            return true;
        } catch (err) {
            setError(err.message);
            return false;
        }
    }

    async function sendReply() {
        if (text.trim() === "" || sending) return;
        setSending(true);
        const ok = await run(() => props.onReply(comment._id, text, replyId.current));
        setSending(false);
        if (ok) {
            setText("");
            setReplying(false);
            replyId.current = crypto.randomUUID(); // the next reply is a new comment
        }
    }

    async function saveEdit() {
        if (editText.trim() === "" || sending) return;
        setSending(true);
        const ok = await run(() => props.onEdit(comment._id, editText));
        setSending(false);
        if (ok) setEditing(false);
    }

    function startEdit() {
        setEditText(comment.body);
        setEditing(true);
    }

    function deleteComment() {
        const question = isMine ? "Delete your comment?" : "Remove this comment as a moderator?";
        if (window.confirm(question)) run(() => props.onDelete(comment._id));
    }

    return (
        <div className={comment._id === props.newId ? "comment comment-new" : "comment"}>
            <div className="comment-header">
                <button className="collapse-btn" onClick={() => setCollapsed(!collapsed)} aria-label={collapsed ? "Expand" : "Collapse"}>
                    {collapsed ? "+" : "−"}
                </button>
                <span className="comment-avatar">{comment.author ? comment.author.username[0].toUpperCase() : "?"}</span>
                <span className="comment-author">{comment.author ? comment.author.username : "[deleted]"}</span>
                <span className="muted">• {timeAgo(comment.createdAt)}</span>
                {comment.editedAt && isVisible && <span className="muted">(edited)</span>}
            </div>

            {!collapsed && (
                <div className="comment-content">
                    {editing ? (
                        <div className="comment-box">
                            <textarea value={editText} onChange={(e) => setEditText(e.target.value)} rows={3} disabled={sending}></textarea>
                            <div className="comment-box-buttons">
                                <button onClick={() => setEditing(false)} disabled={sending}>Cancel</button>
                                <button className="primary" onClick={saveEdit} disabled={sending || editText.trim() === ""}>
                                    {sending ? "Saving..." : "Save"}
                                </button>
                            </div>
                        </div>
                    ) : (
                        <p className={isVisible ? "comment-body" : "comment-body muted"}>{comment.body}</p>
                    )}

                    {!editing && (
                        <div className="comment-actions">
                            {props.myId && isVisible && (
                                <button onClick={() => setReplying(!replying)}>{replying ? "Cancel" : "Reply"}</button>
                            )}
                            {isMine && <button onClick={startEdit}>Edit</button>}
                            {isMine && <button onClick={deleteComment}>Delete</button>}
                            {canRemove && <button onClick={deleteComment}>Remove</button>}
                        </div>
                    )}

                    {replying && (
                        <div className="comment-box">
                            <textarea value={text} onChange={(e) => setText(e.target.value)} placeholder="Write a reply..." rows={3} disabled={sending}></textarea>
                            <div className="comment-box-buttons">
                                <button className="primary" onClick={sendReply} disabled={sending || text.trim() === ""}>
                                    {sending ? "Replying..." : "Reply"}
                                </button>
                            </div>
                        </div>
                    )}

                    {error && <p className="error">{error}</p>}

                    <div className="replies">
                        {comment.replies.map((reply) => (
                            <Comment
                                key={reply._id}
                                comment={reply}
                                myId={props.myId}
                                canModerate={props.canModerate}
                                newId={props.newId}
                                onReply={props.onReply}
                                onEdit={props.onEdit}
                                onDelete={props.onDelete}
                            />
                        ))}
                    </div>
                </div>
            )}
        </div>
    );
}

export default Comment;
