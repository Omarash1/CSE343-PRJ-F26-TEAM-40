import { useEffect, useRef, useState } from "react";
import { Link } from "react-router";
import { api } from "../api.js";
import Comment from "./Comment.jsx";


function CommentSection(props) {
    const [comments, setComments] = useState([]);
    const [canModerate, setCanModerate] = useState(false);
    const [sort, setSort] = useState("new");
    const [newCommentText, setNewCommentText] = useState("");
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [posting, setPosting] = useState(false);
    const [newId, setNewId] = useState(null);       // the comment we just added, shown highlighted

    // same id for the same draft so a double click only saves once
    const draftId = useRef(crypto.randomUUID());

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

    // passed down to every Comment, errors are shown under that comment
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


// returns a new tree (don't change the old one or react won't re-render)
function addReplyToTree(list, parentId, newReply) {
    return list.map((comment) => {
        if (comment._id === parentId) {
            if (comment.replies.some((r) => r._id === newReply._id)) return comment;
            return { ...comment, replies: [...comment.replies, newReply] };
        }
        return { ...comment, replies: addReplyToTree(comment.replies, parentId, newReply) };
    });
}

function updateInTree(list, id, changes) {
    return list.map((comment) => {
        if (comment._id === id) {
            return { ...comment, ...changes };
        }
        return { ...comment, replies: updateInTree(comment.replies, id, changes) };
    });
}

export default CommentSection;
