const express = require("express");
const mongoose = require("mongoose");

const router = express.Router();

// Make user text safe to use inside a regex (so "c++" or "(" can't break it)
const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// One entry per tab: where to look, which fields to match, what to send back
const SOURCES = {
  community: {
    collection: "communities",
    fields: ["name", "description"],
    // private communities are found too (like Reddit): the page asks to join, posts stay hidden
    projection: { name: 1, description: 1, isPrivate: 1, memberCount: 1 },
    toResult: (d) => ({
      id: d._id.toString(),
      type: "community",
      name: d.name,
      title: "r/" + d.name,
      content: d.description || "",
      isPrivate: Boolean(d.isPrivate),
      memberCount: d.memberCount || 0,
    }),
  },
  user: {
    collection: "users",
    fields: ["username", "displayName", "bio"],
    projection: { username: 1, displayName: 1, bio: 1 },
    toResult: (d) => ({
      id: d._id.toString(),
      type: "user",
      name: d.username,
      title: "u/" + d.username,
      content: d.bio || "",
    }),
  },
};

// GET /api/search?q=cat&type=user&page=1&limit=10
/**
 * @openapi
 * /search:
 *   get:
 *     tags: [Search]
 *     summary: Search communities and users
 *     parameters:
 *       - in: query
 *         name: q
 *         required: true
 *         schema:
 *           type: string
 *           maxLength: 100
 *         description: The text to search for
 *       - in: query
 *         name: type
 *         schema:
 *           type: string
 *           enum: [community, user]
 *           default: community
 *         description: Which kind of result to return
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           minimum: 1
 *           default: 1
 *         description: Page number
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           minimum: 1
 *           maximum: 50
 *           default: 10
 *         description: Results per page
 *     responses:
 *       200:
 *         description: One page of results
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 results:
 *                   type: array
 *                   items:
 *                     type: object
 *                     properties:
 *                       id: { type: string }
 *                       type: { type: string, example: user }
 *                       name: { type: string, example: rikoo }
 *                       title: { type: string, example: u/rikoo }
 *                       content: { type: string }
 *                 page: { type: integer }
 *                 limit: { type: integer }
 *                 total: { type: integer }
 *                 totalPages: { type: integer }
 *       400:
 *         description: q is missing or too long, or type is not community or user
 */

router.get("/", async (req, res) => {
  const q = (req.query.q || "").trim();
  const type = req.query.type || "community";
  const page = Math.max(parseInt(req.query.page) || 1, 1);
  const limit = Math.min(Math.max(parseInt(req.query.limit) || 10, 1), 50);

  if (!q) {
    return res.status(400).json({ message: "Query parameter 'q' is required" });
  }
  if (q.length > 100) {
    return res.status(400).json({ message: "Search text is too long" });
  }
  if (!Object.hasOwn(SOURCES, type)) {
    return res.status(400).json({ message: "type must be 'community' or 'user'" });
  }

  const source = SOURCES[type];
  const regex = new RegExp(escapeRegex(q), "i");
  const filter = {
    $or: source.fields.map((field) => ({ [field]: regex })),
    ...(source.extraFilter || {}),
  };
  const collection = mongoose.connection.db.collection(source.collection);

  const [docs, total] = await Promise.all([
    collection
      .find(filter, { projection: source.projection })
      .sort({ _id: 1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .toArray(),
    collection.countDocuments(filter),
  ]);

  res.json({
    results: docs.map(source.toResult),
    page,
    limit,
    total,
    totalPages: Math.ceil(total / limit),
  });
});

module.exports = router;