const express = require("express");
const { viewProfile, viewComments, editProfile, uploadAvatar, removeAvatar } = require("../controllers/userController");
const { requireAuth } = require("../middleware/auth");
const { uploadImage } = require("../middleware/upload");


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
 * /users/{username}/comments:
 *   get:
 *     summary: Get a user's newest 50 comments (private communities are left out)
 *     tags: [Users]
 *     parameters:
 *       - in: path
 *         name: username
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200: { description: "The comments, each with its post title and community name" }
 *       404: { description: User not found }
 */
router.get("/:username/comments", viewComments);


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

/**
 * @openapi
 * /users/me/avatar:
 *   post:
 *     summary: Upload your own profile photo (max 1 MB)
 *     tags: [Users]
 *     security: [{ cookieAuth: [] }]
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             properties:
 *               avatar: { type: string, format: binary }
 *     responses:
 *       200: { description: The updated profile }
 *       400: { description: "No image, wrong type, or too big" }
 *       401: { description: Not logged in }
 */
router.post("/me/avatar", requireAuth, uploadImage, uploadAvatar);

/**
 * @openapi
 * /users/me/avatar:
 *   delete:
 *     summary: Remove your own profile photo
 *     tags: [Users]
 *     security: [{ cookieAuth: [] }]
 *     responses:
 *       200: { description: The updated profile }
 *       401: { description: Not logged in }
 */
router.delete("/me/avatar", requireAuth, removeAvatar);

module.exports = router;
