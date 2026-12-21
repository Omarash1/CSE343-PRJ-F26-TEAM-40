const express = require("express");
const mongoose = require("mongoose");
const Summary = require("../models/Summary");
const { generateSummary } = require("../services/ai");

const router = express.Router();

const MIN_LENGTH = 5;
const MAX_LENGTH = 8000;
/**
 * @openapi
 * /summary/{postId}:
 *   post:
 *     tags: [AI]
 *     summary: Summarize a post with AI
 *     description: Returns a short AI summary of the post. The first request calls the AI and saves the summary, and later requests return the saved one without calling the AI.
 *     parameters:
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
 *       404:
 *         description: Post not found, deleted or removed
 *       502:
 *         description: The AI service returned an error
 *       503:
 *         description: The AI is busy or not configured
 *       504:
 *         description: The AI service did not respond
 */
router.post("/:postId", async (req, res) => {
  const { postId } = req.params;

  if (!mongoose.isValidObjectId(postId)) {
    return res.status(400).json({ message: "Invalid post id" });
  }
  const id = new mongoose.Types.ObjectId(postId);

  const post = await mongoose.connection.db
    .collection("posts")
    .findOne(
      { _id: id },
      { projection: { title: 1, body: 1, isDeleted: 1, isRemoved: 1 } }
    );

  if (!post || post.isDeleted || post.isRemoved) {
    return res.status(404).json({ message: "Post not found" });
  }

  const text = (post.body || "").trim();
  if (text.length < MIN_LENGTH) {
    return res.status(400).json({ message: "This post has too little text to summarize" });
  }

  const existing = await Summary.findOne({ post: id });
  if (existing) {
    return res.json({ summary: existing.summary, cached: true });
  }

  const input = (post.title + "\n\n" + text).slice(0, MAX_LENGTH);
  const summary = await generateSummary(input);

  try {
    await Summary.create({ post: id, summary, aiModel: process.env.AI_MODEL });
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