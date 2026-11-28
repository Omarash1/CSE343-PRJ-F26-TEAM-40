import "./Comment.css"


function Comment(props) {
  const comment = props.comment;

  return (
    <div className="comment">
      <p className="muted">u/{comment.author}</p>
      <p>{comment.body}</p>
      <div className="replies">
        {comment.replies.map((reply) => (
          <Comment key={reply.id} comment={reply} />
        ))}
      </div>
    </div>
  );
}

export default Comment;