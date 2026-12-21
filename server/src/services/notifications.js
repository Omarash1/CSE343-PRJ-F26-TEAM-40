const mongoose = require("mongoose");
const Notification = require("../models/Notification");

function toDto(n) {
  return {
    id: n._id.toString(),
    actor: n.actor.toString(),
    type: n.type,
    post: n.post ? n.post.toString() : null,
    text: n.text,
    read: n.read,
    createdAt: n.createdAt,
  };
}

// Other members call this when something happens (e.g. Member 3 after saving a comment).
// It never throws: a failed notification must not break the real action.
async function createNotification({ recipient, actor, type, post, text }) {
  try {
    if (!mongoose.isObjectIdOrHexString(recipient) || !mongoose.isObjectIdOrHexString(actor)) return null;
    if (String(recipient) === String(actor)) return null; // no notes to yourself

    // chat: one unread "new message" note per sender is enough
    if (type === "message") {
      const dup = await Notification.findOne({ recipient, actor, type, read: false });
      if (dup) return null;
    }

    const n = await Notification.create({ recipient, actor, type, post, text });
    return toDto(n);
  } catch (err) {
    console.error("createNotification failed:", err.message);
    return null;
  }
}

module.exports = { createNotification, toDto };
