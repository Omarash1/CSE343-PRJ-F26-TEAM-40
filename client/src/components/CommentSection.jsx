import { useEffect, useRef, useState } from "react";
import { Link } from "react-router";
import { api } from "../api.js";
import Comment from "./Comment.jsx";


// The comments under a post: the "add a comment" box, the sort menu and the comment tree.
// It keeps the whole tree in state and does all the server calls.
function CommentSection(props) {
    const [comments, setComments] = useState([]);
    const [canModerate, setCanModerate] = useState(false);
    const [sort, setSort] = useState("new");
    const [newCommentText, setNewCommentText] = useState("");
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [posting, setPosting] = useState(false); // true while the new comment is being sent
    const [newId, setNewId] = useState(null);       // the comment we just added, shown highlighted

    // Idempotency key for the comment being written. Clicking "Comment" twice sends the
    // same key, so the server saves it once. A new key is made after it is posted.
    const draftId = useRef(crypto.randomUUID());

    // Load the comments again when the post or the sort changes
    useEffect(() => {
        setLoading(true);
        setError("");
        api(`/posts/${props.postId}/comments?sort=${sort}`)
            .then((data) => {
                setComments(data.comments);
                setCanModerate(data.canModerate);
            })
            .catch((err) => setError(err.message))
            .finally(() => setLoading(false));
    }, [props.postId, sort]);

    async function handleNewComment() {
        if (newCommentText.trim() === "" || posting) return;
        setPosting(true);
        setError("");
        try {
            const newComment = await api(`/posts/${props.postId}/comments`, {
                method: "POST",
                body: { body: newCommentText, requestId: draftId.current },
            });
            // newest first -> put it at the top, oldest first -> at the bottom.
            // If the server sent back one we already show (same key), don't add it again.
            setComments((current) => {
                if (current.some((c) => c._id === newComment._id)) return current;
                return sort === "new" ? [newComment, ...current] : [...current, newComment];
            });
            setNewId(newComment._id);
            setNewCommentText("");
            draftId.current = crypto.randomUUID();
        } catch (err) {
            setError(err.message);
        }
        setPosting(false);
    }

    // These 3 are passed down to every <Comment>. If the server says no, the error is
    // thrown back to that comment, which shows it under itself.
    async function handleReply(parentId, text, requestId) {
        const newReply = await api(`/posts/${props.postId}/comments`, { method: "POST", body: { body: text, parentId, requestId } });
        setComments((current) => addReplyToTree(current, parentId, newReply));
        setNewId(newReply._id);
    }

    async function handleEdit(id, text) {
        const data = await api(`/comments/${id}`, { method: "PATCH", body: { body: text } });
        setComments((current) => updateInTree(current, id, { body: data.body, editedAt: data.editedAt }));
    }

    async function handleDelete(id) {
        const data = await api(`/comments/${id}`, { method: "DELETE" });
        const changes = data.isDeleted
            ? { isDeleted: true, body: "[deleted]", author: null }
            : { isRemoved: true, body: "[removed]", author: null };
        setComments((current) => updateInTree(current, id, changes));
    }

    return (
        <div className="comment-section">
            {props.myId ? (
                <div className="comment-box">
                    <textarea
                        value={newCommentText}
                        onChange={(e) => setNewCommentText(e.target.value)}
                        placeholder="Join the conversation"
                        rows={3}
                        disabled={posting}
                    ></textarea>
                    <div className="comment-box-buttons">
                        <button className="primary" onClick={handleNewComment} disabled={posting || newCommentText.trim() === ""}>
                            {posting ? "Posting..." : "Comment"}
                        </button>
                    </div>
                </div>
            ) : (
                <p className="muted">
                    <Link to="/login" className="auth-link">Log in</Link> to join the conversation.
                </p>
            )}

            <div className="comment-sort">
                <span className="muted">Sort by:</span>
                <select value={sort} onChange={(e) => setSort(e.target.value)}>
                    <option value="new">New</option>
                    <option value="old">Old</option>
                </select>
            </div>

            {error && <p className="error">{error}</p>}
            {loading && <p className="muted">Loading comments...</p>}
            {!loading && comments.length === 0 && !error && <p className="muted">No comments yet. Be the first to comment.</p>}

            {comments.map((comment) => (
                <Comment
                    key={comment._id}
                    comment={comment}
                    myId={props.myId}
                    canModerate={canModerate}
                    newId={newId}
                    onReply={handleReply}
                    onEdit={handleEdit}
                    onDelete={handleDelete}
                />
            ))}
        </div>
    );
}


// Returns a NEW tree with the reply added to its parent's replies.
// We never change the old tree (React only re-renders when it gets a new object).
function addReplyToTree(list, parentId, newReply) {
    return list.map((comment) => {
        if (comment._id === parentId) {
            // Already there (the same reply sent twice)? Keep the list as it is.
            if (comment.replies.some((r) => r._id === newReply._id)) return comment;
            return { ...comment, replies: [...comment.replies, newReply] };
        }
        return { ...comment, replies: addReplyToTree(comment.replies, parentId, newReply) };
    });
}

// Returns a NEW tree where the comment with this id has the given changes
function updateInTree(list, id, changes) {
    return list.map((comment) => {
        if (comment._id === id) {
            return { ...comment, ...changes };
        }
        return { ...comment, replies: updateInTree(comment.replies, id, changes) };
    });
}

export default CommentSection;
