const express = require("express");
const mongoose = require("mongoose");
const multer = require("multer");
const path = require("path");
const fs = require("fs");
const crypto = require("crypto");
const Post = require("../models/Post");
const SavedPost = require("../models/SavedPost");
const Community = require("../models/Community");
const { requireAuth } = require("../middleware/auth");
const { hotScore } = require("../utils/hot");
const { encodeCursor, decodeCursor } = require("../utils/cursor");
const { addMyVotes } = require("../services/votes"); // Member 3: adds myVote to each post

const router = express.Router();

// sort name in the URL -> field in the database
const SORT_FIELDS = { new: "createdAt", top: "score", hot: "hotScore" };
// ?t= for "Top": how far back to look
const TIME_RANGES = { hour: 1, day: 24, week: 24 * 7, month: 24 * 30, year: 24 * 365 };

// ---------- Image upload (for image posts) ----------
// Files are saved in server/uploads/posts and served at /api/uploads/posts/<file>
const UPLOAD_DIR = path.join(__dirname, "../../uploads/posts");
fs.mkdirSync(UPLOAD_DIR, { recursive: true });

// Allowed image types -> file extension to save with
const IMAGE_TYPES = { "image/jpeg": ".jpg", "image/png": ".png", "image/gif": ".gif", "image/webp": ".webp" };

const upload = multer({
  storage: multer.diskStorage({
    destination: UPLOAD_DIR,
    // Random file name, so two users uploading "cat.png" never overwrite each other
    filename: (req, file, cb) => cb(null, Date.now() + "-" + crypto.randomBytes(6).toString("hex") + IMAGE_TYPES[file.mimetype]),
  }),
  limits: { fileSize: 5 * 1024 * 1024 }, // 5 MB
  fileFilter: (req, file, cb) => cb(null, Boolean(IMAGE_TYPES[file.mimetype])), // skip anything that isn't an image
});

// Runs multer and turns its errors (like "file too large") into a 400 answer
function uploadImage(req, res, next) {
  upload.single("image")(req, res, (err) => {
    if (err instanceof multer.MulterError) {
      const message = err.code === "LIMIT_FILE_SIZE" ? "Image must be 5 MB or smaller" : err.message;
      return res.status(400).json({ message });
    }
    next(err);
  });
}

/**
 * @openapi
 * /posts/images:
 *   post:
 *     summary: Upload an image for an image post (returns its URL)
 *     tags: [Posts]
 *     security: [{ cookieAuth: [] }]
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             required: [image]
 *             properties:
 *               image: { type: string, format: binary }
 *     responses:
 *       201: { description: "{ imageUrl } - use it as imageUrl when creating the post" }
 *       400: { description: No image, not an image, or larger than 5 MB }
 *       401: { description: Not logged in }
 */
router.post("/images", requireAuth, uploadImage, (req, res) => {
  if (!req.file) return res.status(400).json({ message: "Choose a JPG, PNG, GIF or WEBP image" });
  res.status(201).json({ imageUrl: "/api/uploads/posts/" + req.file.filename });
});

/**
 * @openapi
 * /posts:
 *   post:
 *     summary: Create a post in a community
 *     tags: [Posts]
 *     security: [{ cookieAuth: [] }]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [title, communityId]
 *             properties:
 *               title: { type: string, maxLength: 300 }
 *               communityId: { type: string, description: Community id or name }
 *               type: { type: string, enum: [text, image, link] }
 *               body: { type: string }
 *               imageUrl: { type: string }
 *               linkUrl: { type: string }
 *     responses:
 *       201: { description: The new post }
 *       400: { description: Invalid input }
 *       401: { description: Not logged in }
 *       403: { description: Private community you haven't joined }
 *       404: { description: Community not found }
 */
router.post("/", requireAuth, async (req, res) => {
  const { title, communityId, type = "text", body = "", imageUrl, linkUrl } = req.body || {};

  // 1. Validate the input before touching the database
  if (!title || !title.trim()) return res.status(400).json({ message: "Title is required" });
  if (title.trim().length > 300) return res.status(400).json({ message: "Title is too long (max 300)" });
  if (!["text", "image", "link"].includes(type)) return res.status(400).json({ message: "Invalid post type" });
  if (!communityId) return res.status(400).json({ message: "Choose a community" });
  if (!mongoose.isValidObjectId(req.user.id)) return res.status(401).json({ message: "Invalid user" });
  if (type === "image" && !isImageUrl(imageUrl)) return res.status(400).json({ message: "Upload an image first" });
  if (type === "link" && !isHttpUrl(linkUrl)) return res.status(400).json({ message: "Enter a valid http(s) link" });

  // The community must exist (Member 4's Community model)
  const community = await findCommunity(communityId);
  if (!community) return res.status(404).json({ message: "Community not found" });
  if (!canSee(community, req.user.id)) {
    return res.status(403).json({ message: `r/${community.name} is private. Join it to post.` });
  }

  // 2. Create the post. The author comes from the login, NEVER from req.body.
  const now = new Date();
  const post = await Post.create({
    title: title.trim(),
    type,
    body: type === "text" ? body : "",
    imageUrl: type === "image" ? imageUrl : undefined,
    linkUrl: type === "link" ? linkUrl : undefined,
    author: req.user.id,
    community: community._id,
    hotScore: hotScore(0, now),
    createdAt: now,
  });

  await post.populate(postDetails()); // send back the community name (and author) too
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
 *       - { in: query, name: feed, schema: { type: string, enum: [home, all] }, description: "home = only communities you joined (if you joined any). all = every community you can see" }
 *       - { in: query, name: community, schema: { type: string }, description: Community id or name (leave empty for all posts) }
 *       - { in: query, name: author, schema: { type: string }, description: "Only this user's posts (username or id), for the profile page" }
 *       - { in: query, name: cursor, schema: { type: string }, description: nextCursor from the previous page }
 *       - { in: query, name: limit, schema: { type: integer, default: 25, maximum: 100 } }
 *     responses:
 *       200: { description: "{ items, nextCursor } - nextCursor is null on the last page" }
 *       400: { description: Invalid cursor }
 *       403: { description: Private community you haven't joined }
 *       404: { description: Community or user not found }
 */
router.get("/", optionalAuth, async (req, res) => {
  const userId = userIdOf(req);
  const sort = SORT_FIELDS[req.query.sort] ? req.query.sort : "hot";
  const field = SORT_FIELDS[sort];
  const limit = Math.min(Math.max(Number(req.query.limit) || 25, 1), 100);

  // Only posts that are still visible
  const filter = { isDeleted: false, isRemoved: false };

  if (req.query.community) {
    // One community's posts (the r/name page), by its id or its name
    const community = await findCommunity(req.query.community);
    if (!community) return res.status(404).json({ message: "Community not found" });
    if (!canSee(community, userId)) {
      return res.status(403).json({ message: `r/${community.name} is private` });
    }
    filter.community = community._id;
  } else {
    // Many communities: hide private communities the user isn't a member of
    const hiddenIds = await Community.find({ isPrivate: true, members: { $ne: userId } }).distinct("_id");
    filter.community = { $nin: hiddenIds };

    // Home feed: only the communities the user joined (like Reddit's Home).
    // A guest, or a user who joined nothing yet, sees everything instead.
    if (req.query.feed === "home" && userId) {
      const joinedIds = await Community.find({ members: userId }).distinct("_id");
      if (joinedIds.length) filter.community = { $in: joinedIds };
    }
  }

  // One user's posts (the profile page, Member 1)
  if (req.query.author) {
    const authorId = await findUserId(req.query.author);
    if (!authorId) return res.status(404).json({ message: "User not found" });
    filter.author = authorId;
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
    .limit(limit + 1) // one extra, only to know if there is another page
    .populate(postDetails()); // replace the community id (and author id) with their names

  const hasMore = posts.length > limit;
  const items = hasMore ? posts.slice(0, limit) : posts;
  const last = items[items.length - 1];
  const nextCursor = hasMore ? encodeCursor(last[field], last._id) : null;

  const withSaved = await withSavedFlags(items, userId);
  res.json({ items: await addMyVotes(withSaved, userId), nextCursor });
});

/**
 * @openapi
 * /posts/saved:
 *   get:
 *     summary: List my saved posts (newest saved first), loaded in pages
 *     tags: [Posts]
 *     security: [{ cookieAuth: [] }]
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
    .populate({ path: "post", populate: postDetails() }); // replace the post id with the full post

  const hasMore = saved.length > limit;
  const page = hasMore ? saved.slice(0, limit) : saved;
  const last = page[page.length - 1];
  const nextCursor = hasMore ? encodeCursor(last.createdAt, last._id) : null;

  // Skip saved posts that were removed by a moderator or no longer exist
  const posts = page.map((s) => s.post).filter((p) => p && !p.isRemoved);
  const items = posts.map((p) => ({ ...p.toObject(), isSaved: true }));

  res.json({ items: await addMyVotes(items, req.user.id), nextCursor });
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
 *       200: { description: The post (with isSaved) }
 *       403: { description: Post in a private community you haven't joined }
 *       404: { description: Post not found }
 */
router.get("/:id", optionalAuth, async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ message: "Post not found" });

  const post = await Post.findById(req.params.id).populate(postDetails());
  if (!post || post.isRemoved) return res.status(404).json({ message: "Post not found" });

  // A post in a private community is only for its members
  const community = await Community.findById(post.community).select("isPrivate members creator moderators");
  if (community && !canSee(community, userIdOf(req))) {
    return res.status(403).json({ message: "This post is in a private community" });
  }

  const withSaved = await withSavedFlags([post], userIdOf(req));
  const [item] = await addMyVotes(withSaved, userIdOf(req));
  item.canModerate = isModeratorOf(community, userIdOf(req)); // shows "Remove post" to moderators
  res.json(item);
});

/**
 * @openapi
 * /posts/{id}:
 *   patch:
 *     summary: Edit your own post (only the body of a text post, like Reddit)
 *     tags: [Posts]
 *     security: [{ cookieAuth: [] }]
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

  await post.populate(postDetails());
  res.json(post);
});

/**
 * @openapi
 * /posts/{id}:
 *   delete:
 *     summary: Delete your own post (soft delete, it shows as "[deleted]"), or remove it as a moderator of its community
 *     tags: [Posts]
 *     security: [{ cookieAuth: [] }]
 *     parameters:
 *       - { in: path, name: id, required: true, schema: { type: string } }
 *     responses:
 *       200: { description: Post deleted }
 *       401: { description: Not logged in }
 *       403: { description: Not your post and you are not a moderator }
 *       404: { description: Post not found }
 */
router.delete("/:id", requireAuth, async (req, res) => {
  const post = await findVisiblePost(req.params.id);
  if (!post) return res.status(404).json({ message: "Post not found" });

  if (!post.author.equals(req.user.id)) {
    // Not the author: a moderator of the community can still remove it (requirement 14)
    const community = await Community.findById(post.community).select("creator moderators");
    if (!isModeratorOf(community, req.user.id)) {
      return res.status(403).json({ message: "You can only delete your own posts" });
    }
    post.isRemoved = true;
    await post.save();
    return res.json({ message: "Post removed by a moderator" });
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
 *     security: [{ cookieAuth: [] }]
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
 *     security: [{ cookieAuth: [] }]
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

// Like requireAuth, but never blocks: a logged-in user gets req.user, a guest still gets in.
// Used on the routes anyone can read (feed, post page), so we know who is asking
// (to hide private communities and to mark saved posts) without forcing a login.
function optionalAuth(req, res, next) {
  const asGuest = { status: () => ({ json: () => next() }) };
  requireAuth(req, asGuest, next);
}

// The logged-in user's id, or null for a guest
function userIdOf(req) {
  return req.user && mongoose.isValidObjectId(req.user.id) ? req.user.id : null;
}

// Private communities (Member 4) are only visible to their members
function isMemberOf(community, userId) {
  return Boolean(userId) && (community.members || []).some((id) => id.equals(userId));
}

// The creator and the moderators of a community can remove posts in it
function isModeratorOf(community, userId) {
  if (!community || !userId) return false;
  if (community.creator && community.creator.equals(userId)) return true;
  return (community.moderators || []).some((id) => id.equals(userId));
}

function canSee(community, userId) {
  return !community.isPrivate || isMemberOf(community, userId);
}

// Adds isSaved: true/false to each post, so the "Save" button shows the right text
async function withSavedFlags(posts, userId) {
  const savedIds = new Set();
  if (userId && posts.length) {
    const saved = await SavedPost.find({ user: userId, post: { $in: posts.map((p) => p._id) } }).select("post");
    saved.forEach((s) => savedIds.add(String(s.post)));
  }
  return posts.map((p) => ({ ...p.toObject(), isSaved: savedIds.has(String(p._id)) }));
}

// Finds a user's id from a username (Member 1's User model) or from an id
async function findUserId(usernameOrId) {
  if (mongoose.isValidObjectId(usernameOrId)) return usernameOrId;
  if (!mongoose.modelNames().includes("User")) return null;
  const user = await mongoose.model("User").findOne({ username: usernameOrId }).select("_id");
  return user ? user._id : null;
}

// Finds a community by its id or by its name (names are saved in lowercase)
async function findCommunity(idOrName) {
  if (mongoose.isValidObjectId(idOrName)) return Community.findById(idOrName);
  return Community.findOne({ name: String(idOrName).trim().toLowerCase() });
}

// Which linked documents to fill in on every post we send back:
// the community's name, and the author's username and avatar.
// The author is only filled in once Member 1's User model is loaded,
// because populate() fails for a model that doesn't exist yet.
function postDetails() {
  const details = [{ path: "community", select: "name" }];
  if (mongoose.modelNames().includes("User")) {
    details.push({ path: "author", select: "username avatarUrl" });
  }
  return details;
}

// An image URL is either one we uploaded (/api/uploads/...) or a normal http(s) link
function isImageUrl(value) {
  return (typeof value === "string" && value.startsWith("/api/uploads/")) || isHttpUrl(value);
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