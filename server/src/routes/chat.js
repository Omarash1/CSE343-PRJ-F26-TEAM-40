const express = require("express");
const mongoose = require("mongoose");
const Message = require("../models/Message");
const { requireAuth } = require("../middleware/auth");
const { saveMessage, toDto } = require("../services/chat");

const router = express.Router();

// GET /api/chat/:userId?before=<message id>&limit=30  (conversation history)
/**
 * @openapi
 * components:
 *   schemas:
 *     Message:
 *       type: object
 *       properties:
 *         id: { type: string }
 *         sender: { type: string }
 *         recipient: { type: string }
 *         text: { type: string }
 *         createdAt: { type: string, format: date-time }
 * /chat/{userId}:
 *   get:
 *     tags: [Chat]
 *     summary: Get conversation history
 *     description: Returns messages between you and another user, oldest first.
 *     parameters:
 *       - { in: path, name: userId, required: true, schema: { type: string } }
 *       - { in: header, name: x-user-id, required: true, schema: { type: string } }
 *       - { in: query, name: before, description: Return messages older than this message id, schema: { type: string } }
 *       - { in: query, name: limit, schema: { type: integer, default: 30, minimum: 1, maximum: 100 } }
 *     responses:
 *       200:
 *         description: A page of messages
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 messages:
 *                   type: array
 *                   items: { $ref: '#/components/schemas/Message' }
 *                 hasMore: { type: boolean }
 *       400: { description: Invalid user id or before value }
 *       401: { description: Not logged in or invalid user }
 */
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