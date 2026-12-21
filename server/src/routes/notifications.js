const express = require("express");
const mongoose = require("mongoose");
const Notification = require("../models/Notification");
const { requireAuth } = require("../middleware/auth");
const { toDto } = require("../services/notifications");

const router = express.Router();

/**
 * @openapi
 * /notifications:
 *   get:
 *     tags: [Notifications]
 *     summary: List my notifications (newest first)
 *     parameters:
 *       - { in: header, name: x-user-id, required: true, schema: { type: string }, description: Temporary login until real auth is merged }
 *       - { in: query, name: before, description: Return notifications older than this id, schema: { type: string } }
 *       - { in: query, name: limit, schema: { type: integer, default: 20, minimum: 1, maximum: 50 } }
 *     responses:
 *       200:
 *         description: A page of notifications
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 notifications:
 *                   type: array
 *                   items:
 *                     type: object
 *                     properties:
 *                       id: { type: string }
 *                       actor: { type: string }
 *                       type: { type: string, enum: [comment, reply, message] }
 *                       post: { type: string, nullable: true }
 *                       text: { type: string }
 *                       read: { type: boolean }
 *                       createdAt: { type: string, format: date-time }
 *                 hasMore: { type: boolean }
 *       400: { description: Invalid before value }
 *       401: { description: Not logged in }
 */
router.get("/", requireAuth, async (req, res) => {
  const me = req.user.id;
  const { before } = req.query;
  const limit = Math.min(Math.max(parseInt(req.query.limit) || 20, 1), 50);

  if (!mongoose.isObjectIdOrHexString(me)) return res.status(401).json({ message: "Invalid user" });
  if (before && !mongoose.isObjectIdOrHexString(before)) {
    return res.status(400).json({ message: "Invalid before value" });
  }

  const filter = { recipient: me };
  if (before) filter._id = { $lt: new mongoose.Types.ObjectId(before) };

  const docs = await Notification.find(filter).sort({ _id: -1 }).limit(limit).lean();
  res.json({ notifications: docs.map(toDto), hasMore: docs.length === limit });
});

/**
 * @openapi
 * /notifications/unread-count:
 *   get:
 *     tags: [Notifications]
 *     summary: How many unread notifications I have (for the bell)
 *     parameters:
 *       - { in: header, name: x-user-id, required: true, schema: { type: string }, description: Temporary login until real auth is merged }
 *     responses:
 *       200:
 *         description: The unread count
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 unread: { type: integer, example: 3 }
 *       401: { description: Not logged in }
 */
router.get("/unread-count", requireAuth, async (req, res) => {
  if (!mongoose.isObjectIdOrHexString(req.user.id)) return res.status(401).json({ message: "Invalid user" });
  const unread = await Notification.countDocuments({ recipient: req.user.id, read: false });
  res.json({ unread });
});

/**
 * @openapi
 * /notifications/read:
 *   post:
 *     tags: [Notifications]
 *     summary: Mark notifications as read
 *     description: Send a list of ids to mark only those, or send nothing to mark all of mine.
 *     parameters:
 *       - { in: header, name: x-user-id, required: true, schema: { type: string }, description: Temporary login until real auth is merged }
 *     requestBody:
 *       required: false
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               ids:
 *                 type: array
 *                 items: { type: string }
 *     responses:
 *       200:
 *         description: How many were marked
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 updated: { type: integer }
 *       400: { description: Invalid ids }
 *       401: { description: Not logged in }
 */
router.post("/read", requireAuth, async (req, res) => {
  if (!mongoose.isObjectIdOrHexString(req.user.id)) return res.status(401).json({ message: "Invalid user" });

  const filter = { recipient: req.user.id, read: false };
  const ids = req.body?.ids;
  if (ids !== undefined) {
    if (!Array.isArray(ids) || ids.length > 100 || !ids.every((i) => mongoose.isObjectIdOrHexString(i))) {
      return res.status(400).json({ message: "ids must be a list of valid ids" });
    }
    filter._id = { $in: ids };
  }

  const result = await Notification.updateMany(filter, { read: true });
  res.json({ updated: result.modifiedCount });
});

module.exports = router;
