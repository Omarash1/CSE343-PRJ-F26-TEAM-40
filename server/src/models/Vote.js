const mongoose = require("mongoose");

// One document = "this user voted on this post".
// value is +1 (upvote) or -1 (downvote). Removing a vote deletes the document.
const voteSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    post: { type: mongoose.Schema.Types.ObjectId, ref: "Post", required: true },
    value: { type: Number, enum: [1, -1], required: true },
  },
  { timestamps: true }
);

// unique: a user can have at most ONE vote on a post.
// Even if two requests arrive at the same moment, MongoDB refuses the second document.
voteSchema.index({ user: 1, post: 1 }, { unique: true });

module.exports = mongoose.model("Vote", voteSchema);
