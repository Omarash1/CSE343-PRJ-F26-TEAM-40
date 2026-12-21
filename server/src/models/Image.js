const mongoose = require("mongoose");

// One uploaded picture for an image post, stored in MongoDB itself.
// Hosting services wipe the server's disk on every restart, so files saved
// in a folder would disappear. The database keeps them. (Max 5 MB each.)
const imageSchema = new mongoose.Schema(
  {
    data: { type: Buffer, required: true },          // the image bytes
    contentType: { type: String, required: true },   // e.g. "image/png"
    uploader: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Image", imageSchema);
