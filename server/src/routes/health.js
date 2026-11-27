const express = require("express");
const mongoose = require("mongoose");

const router = express.Router();

/**
 * @openapi
 * /health:
 *   get:
 *     summary: Check that the server is up and whether the database is connected
 *     tags: [Health]
 *     responses:
 *       200:
 *         description: Server is running
 */
router.get("/", (req, res) => {
  const dbConnected = mongoose.connection.readyState === 1;
  res.status(200).json({ status: "ok", db: dbConnected ? "connected" : "disconnected" });
});

module.exports = router;
