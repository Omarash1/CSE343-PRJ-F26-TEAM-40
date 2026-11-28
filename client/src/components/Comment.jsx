import "./Comment.css"
import { useState } from "react";


function Comment(props) {
    const comment = props.comment;
    const [collapsed, setCollapsed] = useState(false);
    const [replying, setReplying] = useState(false);
    const [text, setText] = useState("");

    return (
        <div className="comment">
            <button onClick={() => setCollapsed(!collapsed)}>
                {collapsed ? "+" : "-"}
            </button>

            <span className="muted">u/{comment.author}</span>

            {!collapsed && <p>{comment.body}</p>}

            {!collapsed && (
                <>
                    <button onClick={() => setReplying(!replying)}>
                        {replying ? "Cancel" : "Reply"}
                    </button>
                    {replying && (
                        <textarea value={text} onChange={(e) => setText(e.target.value)} placeholder="Write a reply..."></textarea>
                    )}
                    {replying && (
                       <button onClick={() => { props.onReply(comment.id, text); setText(""); setReplying(false); }}>
                        Send
                        </button>
                    )}
                </>
            )}


            {!collapsed && (
                <div className="replies">
                    {comment.replies.map((reply) => (
                        <Comment key={reply.id} comment={reply} onReply={props.onReply} />
                    ))}
                </div>
            )}
        </div>
    );
}

export default Comment;