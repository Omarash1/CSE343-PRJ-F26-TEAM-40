const mongoose = require("mongoose");

// One document = "this user saved this post".
// A separate collection (not an array inside User) so the list can grow
// without limit and can be loaded in pages like the feed.
const savedPostSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    post: { type: mongoose.Schema.Types.ObjectId, ref: "Post", required: true },
  },
  { timestamps: true } // createdAt = when it was saved
);

// unique: the same user can't save the same post twice, even if the
// Save button is clicked twice very fast. MongoDB itself refuses the duplicate.
savedPostSchema.index({ user: 1, post: 1 }, { unique: true });

// For "my saved posts, newest saved first"
savedPostSchema.index({ user: 1, createdAt: -1, _id: -1 });

module.exports = mongoose.model("SavedPost", savedPostSchema);