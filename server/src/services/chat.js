const mongoose = require("mongoose");
const Message = require("../models/Message");

const MAX_TEXT = 1000;

function fail(message, status) {
  const err = new Error(message);
  err.status = status;
  return err;
}

function toDto(m) {
  return {
    id: m._id.toString(),
    sender: m.sender.toString(),
    recipient: m.recipient.toString(),
    text: m.text,
    createdAt: m.createdAt,
  };
}

async function saveMessage(senderId, recipientId, rawText) {
  if (!mongoose.isObjectIdOrHexString(senderId)) throw fail("Invalid sender", 401);
  if (!mongoose.isObjectIdOrHexString(recipientId)) throw fail("Invalid user id", 400);
  if (String(senderId).toLowerCase() === String(recipientId).toLowerCase()) {
    throw fail("You cannot message yourself", 400);
  }

  const text = typeof rawText === "string" ? rawText.trim() : "";
  if (!text) throw fail("Message text is required", 400);
  if (text.length > MAX_TEXT) throw fail("Message is too long", 400);

  const exists = await mongoose.connection.db
    .collection("users")
    .countDocuments({ _id: new mongoose.Types.ObjectId(recipientId) }, { limit: 1 });
  if (!exists) throw fail("User not found", 404);

  const message = await Message.create({
    conversationKey: Message.keyFor(senderId, recipientId),
    sender: senderId,
    recipient: recipientId,
    text,
  });

  return toDto(message);
}

module.exports = { saveMessage, toDto };