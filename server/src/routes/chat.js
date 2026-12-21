const express = require("express");
const mongoose = require("mongoose");
const Message = require("../models/Message");
const { requireAuth } = require("../middleware/auth");
const { saveMessage, toDto } = require("../services/chat");

const router = express.Router();

// GET /api/chat/:userId?before=<message id>&limit=30  (conversation history)
router.get("/:userId", requireAuth, async (req, res) => {
  const me = req.user.id;
  const other = req.params.userId;
  const { before } = req.query;
  const limit = Math.min(Math.max(parseInt(req.query.limit) || 30, 1), 100);

  if (!mongoose.isObjectIdOrHexString(me)) {
    return res.status(401).json({ message: "Invalid user" });
  }
  if (!mongoose.isObjectIdOrHexString(other)) {
    return res.status(400).json({ message: "Invalid user id" });
  }
  if (before && !mongoose.isObjectIdOrHexString(before)) {
    return res.status(400).json({ message: "Invalid before value" });
  }

  const filter = { conversationKey: Message.keyFor(me, other) };
  if (before) filter._id = { $lt: new mongoose.Types.ObjectId(before) };

  const docs = await Message.find(filter).sort({ _id: -1 }).limit(limit).lean();

  res.json({
    messages: docs.reverse().map(toDto),
    hasMore: docs.length === limit,
  });
});

// POST /api/chat/:userId  { "text": "hello" }  (send a message)
router.post("/:userId", requireAuth, async (req, res) => {
  const message = await saveMessage(req.user.id, req.params.userId, req.body?.text);
  res.status(201).json(message);
});

module.exports = router;