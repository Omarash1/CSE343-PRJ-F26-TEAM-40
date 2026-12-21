const express = require("express");
const mongoose = require("mongoose");
const Image = require("../models/Image");

const router = express.Router();

/**
 * @openapi
 * /uploads/images/{id}:
 *   get:
 *     summary: Get an uploaded post image
 *     tags: [Posts]
 *     parameters:
 *       - { in: path, name: id, required: true, schema: { type: string } }
 *     responses:
 *       200: { description: The image file }
 *       404: { description: Image not found }
 */
router.get("/:id", async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ message: "Image not found" });

  const image = await Image.findById(req.params.id);
  if (!image) return res.status(404).json({ message: "Image not found" });

  // An image never changes, so the browser can keep it for a year
  res.set("Cache-Control", "public, max-age=31536000, immutable");
  res.type(image.contentType).send(image.data);
});

module.exports = router;
