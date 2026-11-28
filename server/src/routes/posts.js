const express = require("express");
const mongoose = require("mongoose");
const Post = require("../models/Post");
const SavedPost = require("../models/SavedPost");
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
 * /posts/saved:
 *   get:
 *     summary: List my saved posts (newest saved first), loaded in pages
 *     tags: [Posts]
 *     security: [{ fakeUser: [] }]
 *     parameters:
 *       - { in: query, name: cursor, schema: { type: string }, description: nextCursor from the previous page }
 *       - { in: query, name: limit, schema: { type: integer, default: 25, maximum: 100 } }
 *     responses:
 *       200: { description: "{ items, nextCursor }" }
 *       401: { description: Not logged in }
 */
// This route must come BEFORE router.get("/:id"), otherwise Express would
// think "saved" is a post id and send it to the "get one post" route.
router.get("/saved", requireAuth, async (req, res) => {
  if (!mongoose.isValidObjectId(req.user.id)) return res.status(401).json({ message: "Invalid user" });
  const limit = Math.min(Math.max(Number(req.query.limit) || 25, 1), 100);

  const filter = { user: req.user.id };
  if (req.query.cursor) {
    const c = decodeCursor(req.query.cursor);
    if (!c || !mongoose.isValidObjectId(c.id)) return res.status(400).json({ message: "Invalid cursor" });
    const savedAt = new Date(c.v);
    filter.$or = [
      { createdAt: { $lt: savedAt } },
      { createdAt: savedAt, _id: { $lt: new mongoose.Types.ObjectId(c.id) } },
    ];
  }

  const saved = await SavedPost.find(filter)
    .sort({ createdAt: -1, _id: -1 })
    .limit(limit + 1)
    .populate("post"); // replace the post id with the full post

  const hasMore = saved.length > limit;
  const page = hasMore ? saved.slice(0, limit) : saved;
  const last = page[page.length - 1];
  const nextCursor = hasMore ? encodeCursor(last.createdAt, last._id) : null;

  // Skip saved posts that were removed by a moderator or no longer exist
  const items = page.map((s) => s.post).filter((p) => p && !p.isRemoved);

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

/**
 * @openapi
 * /posts/{id}:
 *   patch:
 *     summary: Edit your own post (only the body of a text post, like Reddit)
 *     tags: [Posts]
 *     security: [{ fakeUser: [] }]
 *     parameters:
 *       - { in: path, name: id, required: true, schema: { type: string } }
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [body]
 *             properties:
 *               body: { type: string }
 *     responses:
 *       200: { description: The edited post }
 *       400: { description: Invalid input or not a text post }
 *       401: { description: Not logged in }
 *       403: { description: Not your post }
 *       404: { description: Post not found }
 */
router.patch("/:id", requireAuth, async (req, res) => {
  const post = await findVisiblePost(req.params.id);
  if (!post) return res.status(404).json({ message: "Post not found" });

  // Only the author can edit. Checked on the server, because hiding the
  // Edit button in React does not stop someone sending this request directly.
  if (!post.author.equals(req.user.id)) {
    return res.status(403).json({ message: "You can only edit your own posts" });
  }

  // Like Reddit: the title can't change, and only text posts have a body to edit
  if (post.type !== "text") return res.status(400).json({ message: "Only text posts can be edited" });

  const { body } = req.body || {};
  if (typeof body !== "string") return res.status(400).json({ message: "Body is required" });
  if (body.length > 40000) return res.status(400).json({ message: "Body is too long" });

  post.body = body;
  post.editedAt = new Date(); // the page shows "(edited)"
  await post.save();

  res.json(post);
});

/**
 * @openapi
 * /posts/{id}:
 *   delete:
 *     summary: Delete your own post (soft delete, it shows as "[deleted]")
 *     tags: [Posts]
 *     security: [{ fakeUser: [] }]
 *     parameters:
 *       - { in: path, name: id, required: true, schema: { type: string } }
 *     responses:
 *       200: { description: Post deleted }
 *       401: { description: Not logged in }
 *       403: { description: Not your post }
 *       404: { description: Post not found }
 */
router.delete("/:id", requireAuth, async (req, res) => {
  const post = await findVisiblePost(req.params.id);
  if (!post) return res.status(404).json({ message: "Post not found" });

  if (!post.author.equals(req.user.id)) {
    return res.status(403).json({ message: "You can only delete your own posts" });
  }

  // Soft delete: we keep the post document so its comments (Member 3) still
  // have a post to belong to. We only hide its content and mark it deleted.
  post.isDeleted = true;
  post.body = "";
  post.imageUrl = undefined;
  post.linkUrl = undefined;
  await post.save();

  res.json({ message: "Post deleted" });
});

/**
 * @openapi
 * /posts/{id}/save:
 *   post:
 *     summary: Save a post
 *     tags: [Posts]
 *     security: [{ fakeUser: [] }]
 *     parameters:
 *       - { in: path, name: id, required: true, schema: { type: string } }
 *     responses:
 *       201: { description: Saved }
 *       200: { description: Was already saved }
 *       401: { description: Not logged in }
 *       404: { description: Post not found }
 */
router.post("/:id/save", requireAuth, async (req, res) => {
  if (!mongoose.isValidObjectId(req.user.id)) return res.status(401).json({ message: "Invalid user" });
  const post = await findVisiblePost(req.params.id);
  if (!post) return res.status(404).json({ message: "Post not found" });

  try {
    await SavedPost.create({ user: req.user.id, post: post._id });
    res.status(201).json({ saved: true });
  } catch (err) {
    // 11000 = MongoDB "duplicate key": the unique index says it's already saved
    if (err.code === 11000) return res.status(200).json({ saved: true });
    throw err;
  }
});

/**
 * @openapi
 * /posts/{id}/save:
 *   delete:
 *     summary: Unsave a post
 *     tags: [Posts]
 *     security: [{ fakeUser: [] }]
 *     parameters:
 *       - { in: path, name: id, required: true, schema: { type: string } }
 *     responses:
 *       200: { description: Unsaved (or was not saved) }
 *       401: { description: Not logged in }
 *       404: { description: Invalid post id }
 */
router.delete("/:id/save", requireAuth, async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ message: "Post not found" });
  await SavedPost.deleteOne({ user: req.user.id, post: req.params.id });
  res.json({ saved: false });
});

// Finds a post that still exists and wasn't deleted or removed, or returns null
async function findVisiblePost(id) {
  if (!mongoose.isValidObjectId(id)) return null;
  const post = await Post.findById(id);
  if (!post || post.isDeleted || post.isRemoved) return null;
  return post;
}

function isHttpUrl(value) {
  try {
    const url = new URL(value);
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
}

module.exports = router;