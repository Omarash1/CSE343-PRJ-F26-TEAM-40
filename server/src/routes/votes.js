const express = require("express");
const mongoose = require("mongoose");
const { requireAuth } = require("../middleware/auth");
const { castVote } = require("../services/votes");

const router = express.Router();

/**
 * @openapi
 * /posts/{id}/vote:
 *   put:
 *     summary: Upvote, downvote or remove your vote on a post
 *     description: >
 *       Sets your vote to the given value. Sending the same value twice gives the same result,
 *       so this request is idempotent (that's why it is PUT, not POST).
 *       The vote and the score change run in one MongoDB transaction, so votes sent
 *       at the same time are all counted correctly.
 *     tags: [Votes]
 *     security: [{ cookieAuth: [] }]
 *     parameters:
 *       - { in: path, name: id, required: true, schema: { type: string } }
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [value]
 *             properties:
 *               value: { type: integer, enum: [1, -1, 0], description: "1 = upvote, -1 = downvote, 0 = remove vote" }
 *     responses:
 *       200:
 *         description: The new score and your vote
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 score: { type: integer, example: 42 }
 *                 myVote: { type: integer, example: 1 }
 *       400: { description: "value is not 1, -1 or 0" }
 *       401: { description: Not logged in }
 *       403: { description: "The post is in a private community you haven't joined" }
 *       404: { description: Post not found }
 */
router.put("/posts/:id/vote", requireAuth, async (req, res) => {
  const value = req.body.value;

  if (![1, -1, 0].includes(value)) {
    return res.status(400).json({ message: "value must be 1, -1 or 0" });
  }
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(404).json({ message: "Post not found" });
  }

  try {
    const result = await castVote(req.user.id, req.params.id, value);
    res.json(result);
  } catch (err) {
    res.status(err.status || 500).json({ message: err.message });
  }
});

module.exports = router;
