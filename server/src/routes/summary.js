const express = require("express");
const mongoose = require("mongoose");
const Summary = require("../models/Summary");
const { generateSummary } = require("../services/ai");
const { requireAuth } = require("../middleware/auth");

const router = express.Router();

const MIN_LENGTH = 5; // testing value, change back to 50 before the final demo
const MAX_LENGTH = 8000;
/**
 * @openapi
 * /summary/{postId}:
 *   post:
 *     tags: [AI]
 *     summary: Summarize a post with AI
 *     description: Returns a short AI summary of the post. You must be logged in. The first request calls the AI and saves the summary; later requests return the saved one, unless the post was edited since, in which case a fresh summary is made.
 *     parameters:
 *       - { in: header, name: x-user-id, required: true, schema: { type: string }, description: Temporary login until real auth is merged }
 *       - in: path
 *         name: postId
 *         required: true
 *         schema:
 *           type: string
 *         description: The id of the post to summarize
 *     responses:
 *       200:
 *         description: A summary that was already saved (cached is true)
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 summary: { type: string }
 *                 cached: { type: boolean, example: true }
 *       201:
 *         description: A new summary was created (cached is false)
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 summary: { type: string }
 *                 cached: { type: boolean, example: false }
 *       400:
 *         description: Invalid post id, or the post has too little text
 *       401:
 *         description: Not logged in
 *       404:
 *         description: Post not found, deleted or removed
 *       502:
 *         description: The AI service returned an error
 *       503:
 *         description: The AI is busy or not configured
 *       504:
 *         description: The AI service did not respond
 */
router.post("/:postId", requireAuth, async (req, res) => {
  const { postId } = req.params;

  if (!mongoose.isValidObjectId(postId)) {
    return res.status(400).json({ message: "Invalid post id" });
  }
  const id = new mongoose.Types.ObjectId(postId);

  const post = await mongoose.connection.db
    .collection("posts")
    .findOne(
      { _id: id },
      { projection: { title: 1, body: 1, isDeleted: 1, isRemoved: 1, updatedAt: 1, community: 1 } }
    );

  if (!post || post.isDeleted || post.isRemoved) {
    return res.status(404).json({ message: "Post not found" });
  }

  // Private community: only members may see (and summarize) its posts
  if (post.community) {
    const community = await mongoose.connection.db
      .collection("communities")
      .findOne({ _id: post.community }, { projection: { isPrivate: 1, members: 1 } });
    const isMember = (community?.members || []).some((m) => m.toString() === req.user.id);
    if (community?.isPrivate && !isMember) {
      return res.status(404).json({ message: "Post not found" });
    }
  }

  const text = (post.body || "").trim();
  if (text.length < MIN_LENGTH) {
    return res.status(400).json({ message: "This post has too little text to summarize" });
  }

  // updatedAt of the post when the saved summary was made (changes when the post is edited)
  const version = post.updatedAt ? new Date(post.updatedAt) : null;
  const existing = await Summary.findOne({ post: id });
  const isFresh =
    existing &&
    existing.sourceUpdatedAt &&
    version &&
    existing.sourceUpdatedAt.getTime() === version.getTime();
  if (isFresh) {
    return res.json({ summary: existing.summary, cached: true });
  }

  const input = (post.title + "\n\n" + text).slice(0, MAX_LENGTH);
  const summary = await generateSummary(input);

  if (existing) {
    // the post was edited (or the old summary has no version): replace it
    existing.summary = summary;
    existing.aiModel = process.env.AI_MODEL;
    existing.sourceUpdatedAt = version;
    await existing.save();
    return res.status(201).json({ summary, cached: false });
  }

  try {
    await Summary.create({ post: id, summary, aiModel: process.env.AI_MODEL, sourceUpdatedAt: version });
  } catch (err) {
    if (err.code === 11000) {
      const winner = await Summary.findOne({ post: id });
      return res.json({ summary: winner.summary, cached: true });
    }
    throw err;
  }

  res.status(201).json({ summary, cached: false });
});

module.exports = router;