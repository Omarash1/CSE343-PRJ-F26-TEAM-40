const express = require("express");
const mongoose = require("mongoose");
const jwt = require("jsonwebtoken");
const Comment = require("../models/Comment");
const Post = require("../models/Post");
const Community = require("../models/Community");
const { requireAuth } = require("../middleware/auth");
const { createNotification } = require("../services/notifications"); // Member 5

const router = express.Router();

/**
 * @openapi
 * /posts/{postId}/comments:
 *   get:
 *     summary: Get all comments of a post as a tree (replies inside their parent)
 *     description: Loads every comment of the post with ONE database query, then builds the tree in memory.
 *     tags: [Comments]
 *     parameters:
 *       - { in: path, name: postId, required: true, schema: { type: string } }
 *       - { in: query, name: sort, schema: { type: string, enum: [new, old], default: new } }
 *     responses:
 *       200: { description: "{ comments, canModerate } - comments is the tree, canModerate is true for the community's moderators" }
 *       403: { description: Post in a private community you haven't joined }
 *       404: { description: Post not found }
 */
router.get("/posts/:postId/comments", async (req, res) => {
  const userId = readUserId(req);
  const post = await findPost(req.params.postId);
  if (!post) return res.status(404).json({ message: "Post not found" });

  const community = await Community.findById(post.community);
  if (!canSee(community, userId)) {
    return res.status(403).json({ message: "This post is in a private community" });
  }

  // new = newest first, old = oldest first
  const order = req.query.sort === "old" ? 1 : -1;

  const comments = await Comment.find({ post: post._id })
    .sort({ createdAt: order })
    .populate("author", "username")
    .lean(); // plain objects, faster and easy to change

  res.json({ comments: buildTree(comments), canModerate: isModerator(community, userId) });
});

/**
 * @openapi
 * /posts/{postId}/comments:
 *   post:
 *     summary: Add a comment to a post, or a reply to a comment (send parentId)
 *     tags: [Comments]
 *     security: [{ cookieAuth: [] }]
 *     parameters:
 *       - { in: path, name: postId, required: true, schema: { type: string } }
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [body]
 *             properties:
 *               body: { type: string, example: "Nice post!" }
 *               parentId: { type: string, description: "The comment you reply to. Leave it out for a top-level comment" }
 *               requestId: { type: string, description: "Idempotency key: a random id made once per comment. Sending the same one again returns the first comment instead of saving a copy" }
 *     responses:
 *       201: { description: The new comment }
 *       200: { description: Same requestId sent again - the comment that was already saved }
 *       400: { description: Empty comment, or the parent comment can't be replied to }
 *       401: { description: Not logged in }
 *       403: { description: Post in a private community you haven't joined }
 *       404: { description: Post not found }
 */
router.post("/posts/:postId/comments", requireAuth, async (req, res) => {
  const body = typeof req.body.body === "string" ? req.body.body.trim() : "";
  const parentId = req.body.parentId || null;
  const requestId = typeof req.body.requestId === "string" ? req.body.requestId.slice(0, 100) : undefined;

  if (!body) return res.status(400).json({ message: "Comment can't be empty" });
  if (body.length > 10000) return res.status(400).json({ message: "Comment is too long" });

  const post = await findPost(req.params.postId);
  if (!post || post.isDeleted) return res.status(404).json({ message: "Post not found" });

  const community = await Community.findById(post.community);
  if (!canSee(community, req.user.id)) {
    return res.status(403).json({ message: "This post is in a private community" });
  }

  // A reply: the parent must be a comment on the SAME post, and still visible
  let parent = null;
  if (parentId) {
    parent = mongoose.isValidObjectId(parentId) ? await Comment.findById(parentId) : null;
    if (!parent || !parent.post.equals(post._id)) {
      return res.status(400).json({ message: "The comment you reply to doesn't exist" });
    }
    if (parent.isDeleted || parent.isRemoved) {
      return res.status(400).json({ message: "You can't reply to a deleted comment" });
    }
  }

  // Already saved with this requestId (the same comment sent twice)? Send that one back.
  if (requestId) {
    const saved = await findByRequestId(req.user.id, requestId);
    if (saved) return res.status(200).json(saved);
  }

  let comment;
  try {
    comment = await Comment.create({ post: post._id, author: req.user.id, parent: parentId, body, requestId });
  } catch (err) {
    // 11000 = the unique index refused a copy: both requests arrived at the same moment
    if (err.code === 11000 && requestId) return res.status(200).json(await findByRequestId(req.user.id, requestId));
    throw err;
  }

  // Member 2's post shows how many comments it has. $inc is atomic, so two comments
  // added at the same moment are both counted.
  await Post.updateOne({ _id: post._id }, { $inc: { commentCount: 1 } });

  await comment.populate("author", "username");

  // Tell the person who gets the answer: the parent comment's author for a reply,
  // the post's author for a top-level comment. createNotification skips yourself
  // and never throws, so a failed notification can't break the comment.
  await createNotification({
    recipient: parent ? parent.author : post.author,
    actor: req.user.id,
    type: parent ? "reply" : "comment",
    post: post._id,
    text: parent
      ? `u/${comment.author.username} replied to your comment`
      : `u/${comment.author.username} commented on your post`,
  });

  res.status(201).json({ ...comment.toObject(), replies: [] });
});

/**
 * @openapi
 * /comments/{id}:
 *   patch:
 *     summary: Edit your own comment
 *     tags: [Comments]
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
 *       200: { description: The edited comment }
 *       400: { description: Empty comment }
 *       401: { description: Not logged in }
 *       403: { description: Not your comment }
 *       404: { description: Comment not found }
 */
router.patch("/comments/:id", requireAuth, async (req, res) => {
  const body = typeof req.body.body === "string" ? req.body.body.trim() : "";
  if (!body) return res.status(400).json({ message: "Comment can't be empty" });
  if (body.length > 10000) return res.status(400).json({ message: "Comment is too long" });

  const comment = await findComment(req.params.id);
  if (!comment || comment.isDeleted || comment.isRemoved) {
    return res.status(404).json({ message: "Comment not found" });
  }
  if (!comment.author.equals(req.user.id)) {
    return res.status(403).json({ message: "You can only edit your own comments" });
  }

  comment.body = body;
  comment.editedAt = new Date();
  await comment.save();

  res.json({ _id: comment._id, body: comment.body, editedAt: comment.editedAt });
});

/**
 * @openapi
 * /comments/{id}:
 *   delete:
 *     summary: Delete your own comment, or remove one as a moderator of the community
 *     description: >
 *       Soft delete. The comment stays in the database so its replies keep their place in the tree.
 *       The author deleting it shows "[deleted]". A moderator removing it shows "[removed]".
 *     tags: [Comments]
 *     security: [{ cookieAuth: [] }]
 *     parameters:
 *       - { in: path, name: id, required: true, schema: { type: string } }
 *     responses:
 *       200: { description: "{ isDeleted, isRemoved }" }
 *       401: { description: Not logged in }
 *       403: { description: Not your comment and you are not a moderator }
 *       404: { description: Comment not found }
 */
router.delete("/comments/:id", requireAuth, async (req, res) => {
  const comment = await findComment(req.params.id);
  if (!comment || comment.isDeleted || comment.isRemoved) {
    return res.status(404).json({ message: "Comment not found" });
  }

  if (comment.author.equals(req.user.id)) {
    // The author deletes it: we don't keep their text
    comment.isDeleted = true;
    comment.body = "[deleted]";
  } else {
    // Someone else: only a moderator of the post's community may remove it
    const post = await Post.findById(comment.post);
    const community = post ? await Community.findById(post.community) : null;
    if (!isModerator(community, req.user.id)) {
      return res.status(403).json({ message: "You can only delete your own comments" });
    }
    comment.isRemoved = true;
  }

  await comment.save();
  await Post.updateOne({ _id: comment.post }, { $inc: { commentCount: -1 } });

  res.json({ isDeleted: comment.isDeleted, isRemoved: comment.isRemoved });
});

// ---------- helpers ----------

// The comment this author already sent with this requestId, ready to send back, or null
async function findByRequestId(authorId, requestId) {
  const comment = await Comment.findOne({ author: authorId, requestId }).populate("author", "username");
  return comment ? { ...comment.toObject(), replies: [] } : null;
}

// Turns the flat list of comments into a tree: each comment gets a replies array.
// 1. put every comment in an object by its id
// 2. add each comment to its parent's replies (or to the top level if it has no parent)
// The list is already sorted, so replies keep the same order.
function buildTree(comments) {
  const byId = {};
  const topLevel = [];

  comments.forEach((comment) => {
    byId[comment._id] = hideIfDeleted({ ...comment, replies: [] });
  });

  comments.forEach((comment) => {
    const node = byId[comment._id];
    if (comment.parent && byId[comment.parent]) {
      byId[comment.parent].replies.push(node);
    } else {
      topLevel.push(node);
    }
  });

  return topLevel;
}

// A deleted or removed comment keeps its place (so its replies still show),
// but we don't send its text or its author
function hideIfDeleted(comment) {
  if (comment.isDeleted) return { ...comment, body: "[deleted]", author: null };
  if (comment.isRemoved) return { ...comment, body: "[removed]", author: null };
  return comment;
}

// The logged-in user's id from the login cookie, or null for a guest.
// Reading comments doesn't need a login, so this never blocks the request.
function readUserId(req) {
  try {
    return jwt.verify(req.cookies.accessToken, process.env.JWT_ACCESS_SECRET).userId;
  } catch {
    return null;
  }
}

async function findPost(id) {
  if (!mongoose.isValidObjectId(id)) return null;
  const post = await Post.findById(id);
  if (!post || post.isRemoved) return null;
  return post;
}

async function findComment(id) {
  if (!mongoose.isValidObjectId(id)) return null;
  return Comment.findById(id);
}

// Private communities (Member 4) are only for their members
function canSee(community, userId) {
  if (!community || !community.isPrivate) return true;
  return Boolean(userId) && community.members.some((member) => member.equals(userId));
}

// The creator and the moderators of a community can remove comments in it
function isModerator(community, userId) {
  if (!community || !userId) return false;
  if (community.creator.equals(userId)) return true;
  return (community.moderators || []).some((moderator) => moderator.equals(userId));
}

module.exports = router;
