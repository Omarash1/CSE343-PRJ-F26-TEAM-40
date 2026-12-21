const mongoose = require("mongoose");

// One comment on a post. A reply is a comment with a parent.
//   parent = null       -> top-level comment
//   parent = comment id -> reply to that comment
// We store only the parent (not a list of replies), and build the tree
// when we load a post's comments (see routes/comments.js).
const commentSchema = new mongoose.Schema(
  {
    post: { type: mongoose.Schema.Types.ObjectId, ref: "Post", required: true },
    author: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    parent: { type: mongoose.Schema.Types.ObjectId, ref: "Comment", default: null },
    body: { type: String, required: true, trim: true, maxlength: 10000 },

    isDeleted: { type: Boolean, default: false }, // the author deleted it -> shows "[deleted]"
    isRemoved: { type: Boolean, default: false }, // a moderator removed it -> shows "[removed]"
    editedAt: { type: Date },

    // Idempotency key: a random id the browser makes for each new comment it sends.
    // If the same comment is sent twice (double click, network retry), we find it by this id.
    requestId: { type: String, maxlength: 100 },
  },
  { timestamps: true }
);

// Loading a post's comments = one query that reads them in order using this index
commentSchema.index({ post: 1, createdAt: 1 });

// One comment per author and requestId. "partial" = only comments that have a requestId
// (older comments don't). MongoDB refuses the second copy even if both arrive at once.
commentSchema.index(
  { author: 1, requestId: 1 },
  { unique: true, partialFilterExpression: { requestId: { $type: "string" } } }
);

module.exports = mongoose.model("Comment", commentSchema);
