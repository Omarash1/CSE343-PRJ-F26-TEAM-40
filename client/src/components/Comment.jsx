import "./Comment.css"
import { useState } from "react";


function Comment(props) {
  const comment = props.comment;
  const [collapsed, setCollapsed] = useState(false);

  return (
    <div className="comment">
        <button onClick={() => setCollapsed( !collapsed )}>
        { collapsed ? "+" : "-" }
        </button>
      <span className="muted">u/{comment.author}</span>

      { !collapsed && <p>{comment.body}</p> }
      { !collapsed && (
        <div className="replies">
          {comment.replies.map((reply) => (
            <Comment key={reply.id} comment={reply} />
          ))}
        </div>
      ) }
    </div>
  );
}

export default Comment;