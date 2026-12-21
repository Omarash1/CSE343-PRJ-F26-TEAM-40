const express = require("express");
const mongoose = require("mongoose");
const Message = require("../models/Message");
const { requireAuth } = require("../middleware/auth");
const { saveMessage, toDto } = require("../services/chat");
const { createNotification } = require("../services/notifications");

const router = express.Router();

/**
 * @openapi
 * /chat:
 *   get:
 *     tags: [Chat]
 *     summary: List my conversations
 *     description: One row per person I have chatted with, with the last message, newest conversation first.
 *     parameters:
 *       - { in: header, name: x-user-id, required: true, schema: { type: string }, description: Temporary login until real auth is merged }
 *     responses:
 *       200:
 *         description: My conversations
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 conversations:
 *                   type: array
 *                   items:
 *                     type: object
 *                     properties:
 *                       userId: { type: string }
 *                       username: { type: string }
 *                       displayName: { type: string }
 *                       lastMessage: { $ref: '#/components/schemas/Message' }
 *       401: { description: Not logged in or invalid user }
 */
router.get("/", requireAuth, async (req, res) => {
  const me = req.user.id;
  if (!mongoose.isObjectIdOrHexString(me)) {
    return res.status(401).json({ message: "Invalid user" });
  }
  const meId = new mongoose.Types.ObjectId(me);

  // newest message of each conversation I am part of
  const last = await Message.aggregate([
    { $match: { $or: [{ sender: meId }, { recipient: meId }] } },
    { $sort: { _id: -1 } },
    { $group: { _id: "$conversationKey", message: { $first: "$$ROOT" } } },
    { $sort: { "message._id": -1 } },
    { $limit: 50 },
  ]);

  // look up the other person's name (never email or password)
  const otherIds = last.map((c) =>
    c.message.sender.equals(meId) ? c.message.recipient : c.message.sender
  );
  const users = await mongoose.connection.db
    .collection("users")
    .find({ _id: { $in: otherIds } }, { projection: { username: 1, displayName: 1 } })
    .toArray();
  const byId = new Map(users.map((u) => [u._id.toString(), u]));

  const conversations = last.map((c, i) => {
    const other = byId.get(otherIds[i].toString());
    return {
      userId: otherIds[i].toString(),
      username: other?.username || "unknown",
      displayName: other?.displayName || "",
      lastMessage: toDto(c.message),
    };
  });

  res.json({ conversations });
});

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
 *       - { in: header, name: x-user-id, required: true, schema: { type: string }, description: Temporary login until real auth is merged }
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
 *   post:
 *     tags: [Chat]
 *     summary: Send a message
 *     description: Sends a text message from you to another user.
 *     parameters:
 *       - { in: path, name: userId, required: true, schema: { type: string }, description: The receiver }
 *       - { in: header, name: x-user-id, required: true, schema: { type: string }, description: Temporary login until real auth is merged }
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [text]
 *             properties:
 *               text: { type: string, maxLength: 1000, example: Hello }
 *     responses:
 *       201:
 *         description: The saved message
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Message' }
 *       400: { description: Invalid user id, empty text or text too long }
 *       401: { description: Not logged in }
 *       404: { description: Receiver does not exist }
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
  await createNotification({
    recipient: req.params.userId,
    actor: req.user.id,
    type: "message",
    text: "You have a new message",
  });
  res.status(201).json(message);
});

module.exports = router;