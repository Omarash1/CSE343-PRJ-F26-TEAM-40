const express = require("express");

const router = express.Router();

const communities = [
  { id: 1, name: "cats", description: "Cute, funny and weird cats from around the world" },
  { id: 2, name: "pizza", description: "Homemade pizza, hot takes and the best slices in town" },
  { id: 3, name: "programming", description: "Questions, tips and projects for people who code" },
  { id: 4, name: "movies", description: "Reviews and discussions about movies, old and new" },
];

const users = [
  { id: 1, username: "sara", bio: "Cat mom and coffee addict" },
  { id: 2, username: "omar", bio: "Learning programming one bug at a time" },
  { id: 3, username: "catfan99", bio: "Posting cat pictures daily" },
];

const searchable = [
  ...communities.map((c) => ({ id: c.id, type: "community", name: c.name, title: "r/" + c.name, content: c.description })),
  ...users.map((u) => ({ id: u.id, type: "user", name: u.username, title: "u/" + u.username, content: u.bio })),
];

// GET /api/search?q=cat&type=user&page=1&limit=10
router.get("/", (req, res) => {
  const q = (req.query.q || "").trim().toLowerCase();
  const type = req.query.type; // "community" | "user" | undefined (both)
  const page = Math.max(parseInt(req.query.page) || 1, 1);
  const limit = Math.min(Math.max(parseInt(req.query.limit) || 10, 1), 50);

  if (!q) {
    return res.status(400).json({ message: "Query parameter 'q' is required" });
  }
  if (type && !["community", "user"].includes(type)) {
    return res.status(400).json({ message: "type must be 'community' or 'user'" });
  }

  const matches = searchable.filter(
    (item) =>
      (!type || item.type === type) &&
      (item.name.toLowerCase().includes(q) || item.content.toLowerCase().includes(q))
  );

  const total = matches.length;
  const results = matches.slice((page - 1) * limit, page * limit);

  res.json({ results, page, limit, total, totalPages: Math.ceil(total / limit) });
});

module.exports = router;