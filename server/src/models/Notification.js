const mongoose = require("mongoose");

// One notification = one note for one user ("Sara replied to your post")
const notificationSchema = new mongoose.Schema(
  {
    recipient: { type: mongoose.Schema.Types.ObjectId, required: true }, // who gets the note
    actor: { type: mongoose.Schema.Types.ObjectId, required: true }, // who caused it
    type: { type: String, enum: ["comment", "reply", "message"], required: true },
    post: { type: mongoose.Schema.Types.ObjectId }, // for comment / reply
    text: { type: String, required: true, maxlength: 200 },
    read: { type: Boolean, default: false },
  },
  { timestamps: true }
);

// fast: "my newest notifications" and "how many unread"
notificationSchema.index({ recipient: 1, _id: -1 });
notificationSchema.index({ recipient: 1, read: 1 });

module.exports = mongoose.model("Notification", notificationSchema);
