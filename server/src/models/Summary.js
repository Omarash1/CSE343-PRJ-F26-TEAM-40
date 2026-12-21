const mongoose = require("mongoose");

const summarySchema = new mongoose.Schema(
  {
    post: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Post",
      required: true,
      unique: true,
    },
    summary: { type: String, required: true },
    aiModel: { type: String },
    sourceUpdatedAt: { type: Date }, // post.updatedAt when this summary was made
  },
  { timestamps: true }
);

module.exports = mongoose.model("Summary", summarySchema);