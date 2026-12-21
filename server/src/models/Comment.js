const mongoose = require("mongoose");

// a reply is just a comment with a parent (null = top level)
const commentSchema = new mongoose.Schema(
  {
    post: { type: mongoose.Schema.Types.ObjectId, ref: "Post", required: true },
    author: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    parent: { type: mongoose.Schema.Types.ObjectId, ref: "Comment", default: null },
    body: { type: String, required: true, trim: true, maxlength: 10000 },

    isDeleted: { type: Boolean, default: false }, // deleted by author
    isRemoved: { type: Boolean, default: false }, // removed by a mod
    editedAt: { type: Date },

    // sent by the client so a double click doesn't make 2 comments
    requestId: { type: String, maxlength: 100 },
  },
  { timestamps: true }
);

commentSchema.index({ post: 1, createdAt: 1 });

commentSchema.index(
  { author: 1, requestId: 1 },
  { unique: true, partialFilterExpression: { requestId: { $type: "string" } } }
);

module.exports = mongoose.model("Comment", commentSchema);
