const express = require("express");
const mongoose = require("mongoose");
const Post = require("../models/Post");
const { requireAuth } = require("../middleware/auth");
const { hotScore } = require("../utils/hot");
const { encodeCursor, decodeCursor } = require("../utils/cursor");

const router = express.Router();

// sort name in the URL -> field in the database
const SORT_FIELDS = { new: "createdAt", top: "score", hot: "hotScore" };
// ?t= for "Top": how far back to look
const TIME_RANGES = { hour: 1, day: 24, week: 24 * 7, month: 24 * 30, year: 24 * 365 };

/**
 * @openapi
 * /posts:
 *   post:
 *     summary: Create a post in a community
 *     tags: [Posts]
 *     security: [{ fakeUser: [] }]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [title, communityId]
 *             properties:
 *               title: { type: string, maxLength: 300 }
 *               communityId: { type: string }
 *               type: { type: string, enum: [text, image, link] }
 *               body: { type: string }
 *               imageUrl: { type: string }
 *               linkUrl: { type: string }
 *     responses:
 *       201: { description: The new post }
 *       400: { description: Invalid input }
 *       401: { description: Not logged in }
 */
router.post("/", requireAuth, async (req, res) => {
  const { title, communityId, type = "text", body = "", imageUrl, linkUrl } = req.body || {};

  // 1. Validate the input before touching the database
  if (!title || !title.trim()) return res.status(400).json({ message: "Title is required" });
  if (title.trim().length > 300) return res.status(400).json({ message: "Title is too long (max 300)" });
  if (!["text", "image", "link"].includes(type)) return res.status(400).json({ message: "Invalid post type" });
  if (!mongoose.isValidObjectId(communityId)) return res.status(400).json({ message: "Invalid community" });
  if (!mongoose.isValidObjectId(req.user.id)) return res.status(401).json({ message: "Invalid user" });
  if (type === "image" && !imageUrl) return res.status(400).json({ message: "Image is required" });
  if (type === "link" && !isHttpUrl(linkUrl)) return res.status(400).json({ message: "Enter a valid http(s) link" });

  // TODO when Member 4's Community model exists: check the community exists,
  // and if it is private, that req.user is a member.

  // 2. Create the post. The author comes from the login, NEVER from req.body.
  const now = new Date();
  const post = await Post.create({
    title: title.trim(),
    type,
    body: type === "text" ? body : "",
    imageUrl: type === "image" ? imageUrl : undefined,
    linkUrl: type === "link" ? linkUrl : undefined,
    author: req.user.id,
    community: communityId,
    hotScore: hotScore(0, now),
    createdAt: now,
  });

  res.status(201).json(post);
});

/**
 * @openapi
 * /posts:
 *   get:
 *     summary: List posts (feed or one community), sorted and loaded in pages
 *     tags: [Posts]
 *     parameters:
 *       - { in: query, name: sort, schema: { type: string, enum: [hot, new, top], default: hot } }
 *       - { in: query, name: t, schema: { type: string, enum: [hour, day, week, month, year, all] }, description: Time range for "top" }
 *       - { in: query, name: community, schema: { type: string }, description: Community id (leave empty for all posts) }
 *       - { in: query, name: cursor, schema: { type: string }, description: nextCursor from the previous page }
 *       - { in: query, name: limit, schema: { type: integer, default: 25, maximum: 100 } }
 *     responses:
 *       200: { description: "{ items, nextCursor } - nextCursor is null on the last page" }
 *       400: { description: Invalid cursor or community }
 */
router.get("/", async (req, res) => {
  const sort = SORT_FIELDS[req.query.sort] ? req.query.sort : "hot";
  const field = SORT_FIELDS[sort];
  const limit = Math.min(Math.max(Number(req.query.limit) || 25, 1), 100);

  // Only posts that are still visible
  const filter = { isDeleted: false, isRemoved: false };

  if (req.query.community) {
    if (!mongoose.isValidObjectId(req.query.community)) {
      return res.status(400).json({ message: "Invalid community" });
    }
    filter.community = req.query.community;
  }

  // "Top of this week" etc.
  if (sort === "top" && TIME_RANGES[req.query.t]) {
    filter.createdAt = { $gte: new Date(Date.now() - TIME_RANGES[req.query.t] * 3600 * 1000) };
  }

  // Cursor: only posts that come AFTER the last post of the previous page
  if (req.query.cursor) {
    const c = decodeCursor(req.query.cursor);
    if (!c || !mongoose.isValidObjectId(c.id)) return res.status(400).json({ message: "Invalid cursor" });
    const value = field === "createdAt" ? new Date(c.v) : c.v;
    filter.$or = [
      { [field]: { $lt: value } },                                          // lower sort value
      { [field]: value, _id: { $lt: new mongoose.Types.ObjectId(c.id) } }, // same value, older _id
    ];
  }

  const posts = await Post.find(filter)
    .sort({ [field]: -1, _id: -1 })
    .limit(limit + 1); // one extra, only to know if there is another page
  // TODO when the User and Community models exist:
  //   .populate("author", "username avatar").populate("community", "name icon")

  const hasMore = posts.length > limit;
  const items = hasMore ? posts.slice(0, limit) : posts;
  const last = items[items.length - 1];
  const nextCursor = hasMore ? encodeCursor(last[field], last._id) : null;

  res.json({ items, nextCursor });
});

/**
 * @openapi
 * /posts/{id}:
 *   get:
 *     summary: Get one post
 *     tags: [Posts]
 *     parameters:
 *       - { in: path, name: id, required: true, schema: { type: string } }
 *     responses:
 *       200: { description: The post }
 *       404: { description: Post not found }
 */
router.get("/:id", async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ message: "Post not found" });

  const post = await Post.findById(req.params.id);
  if (!post || post.isRemoved) return res.status(404).json({ message: "Post not found" });

  res.json(post);
});

function isHttpUrl(value) {
  try {
    const url = new URL(value);
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
}

module.exports = router;