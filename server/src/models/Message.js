const mongoose = require("mongoose");

const messageSchema = new mongoose.Schema(
  {
    conversationKey: { type: String, required: true },
    sender: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    recipient: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    text: { type: String, required: true, trim: true, maxlength: 1000 },
  },
  { timestamps: true }
);

// Loading a conversation: same key, newest first
messageSchema.index({ conversationKey: 1, _id: -1 });

// The same key for both directions: ids sorted, then joined
messageSchema.statics.keyFor = function (a, b) {
  const ids = [a, b].map((id) => new mongoose.Types.ObjectId(id).toString());
  return ids.sort().join(":");
};

module.exports = mongoose.model("Message", messageSchema);