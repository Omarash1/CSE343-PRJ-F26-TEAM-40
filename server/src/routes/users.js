const express = require("express");
const { viewProfile, editProfile } = require("../controllers/userController");
const { requireAuth } = require("../middleware/auth");

const router = express.Router();

/**
 * @openapi
 * /users/{username}:
 *   get:
 *     summary: View a user's public profile
 *     tags: [Users]
 *     parameters:
 *       - in: path
 *         name: username
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200: { description: The public profile }
 *       404: { description: User not found }
 */
router.get("/:username", viewProfile);


/**
 * @openapi
 * /users/me:
 *   put:
 *     summary: Edit your own display name and bio
 *     tags: [Users]
 *     security: [{ cookieAuth: [] }]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               displayName: { type: string, maxLength: 30 }
 *               bio: { type: string, maxLength: 200 }
 *     responses:
 *       200: { description: The updated profile }
 *       400: { description: Display name or bio too long }
 *       401: { description: Not logged in }
 */
router.put("/me", requireAuth, editProfile); 

module.exports = router;
