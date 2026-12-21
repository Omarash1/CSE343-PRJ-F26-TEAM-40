const express = require('express');
const { requireAuth, optionalAuth } = require('../middleware/auth');
const {
  createCommunity,
  getCommunities,
  getCommunityByName,
  joinCommunity,
  leaveCommunity,
  addModerator,
  addMember,
  removeModerator,
  updateCommunity,
  deleteCommunity,
} = require('../controllers/communityController');
const { requireCommunityModerator } = require('../middleware/communityModeration');

const router = express.Router();

// Anyone can look at communities (GET). Creating, joining and editing need a login.
router.use((req, res, next) => (req.method === 'GET' ? optionalAuth(req, res, next) : requireAuth(req, res, next)));

/**
 * @openapi
 * /communities:
 *   get:
 *     summary: List public communities and private communities the user joined
 *     tags: [Communities]
 *     security: [{ cookieAuth: [] }]
 *     responses:
 *       200: { description: Communities returned }
 */
router.get('/', getCommunities);

/**
 * @openapi
 * /communities:
 *   post:
 *     summary: Create a community
 *     tags: [Communities]
 *     security: [{ cookieAuth: [] }]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [name]
 *             properties:
 *               name: { type: string }
 *               description: { type: string }
 *               isPrivate: { type: boolean }
 *     responses:
 *       201: { description: Community created }
 */
router.post('/', createCommunity);

/**
 * @openapi
 * /communities/{name}:
 *   get:
 *     summary: Get a community
 *     tags: [Communities]
 *     security: [{ cookieAuth: [] }]
 *     parameters:
 *       - in: path
 *         name: name
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200: { description: Community returned }
 *       403: { description: Private community access denied }
 */
router.get('/:name', getCommunityByName);

/**
 * @openapi
 * /communities/{name}/join:
 *   post:
 *     summary: Join a community
 *     tags: [Communities]
 *     security: [{ cookieAuth: [] }]
 *     parameters:
 *       - in: path
 *         name: name
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200: { description: Community joined }
 */
router.post('/:name/join', joinCommunity);

/**
 * @openapi
 * /communities/{name}/join:
 *   delete:
 *     summary: Leave a community
 *     tags: [Communities]
 *     security: [{ cookieAuth: [] }]
 *     parameters:
 *       - in: path
 *         name: name
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200: { description: Community left }
 */
router.delete('/:name/join', leaveCommunity);

/**
 * @openapi
 * /communities/{name}/moderators:
 *   post:
 *     summary: Add a moderator (creator only)
 *     tags: [Moderation]
 *     security: [{ cookieAuth: [] }]
 *     parameters:
 *       - in: path
 *         name: name
 *         required: true
 *         schema: { type: string }
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [userId]
 *             properties:
 *               userId: { type: string, description: A username or a user id }
 *     responses:
 *       200: { description: Moderator added }
 *       403: { description: Creator permission required }
 */
router.post('/:name/moderators', addModerator);

/**
 * @openapi
 * /communities/{name}/members:
 *   post:
 *     summary: Add a member by username (moderators only). This is how people get into a private community.
 *     tags: [Moderation]
 *     security: [{ cookieAuth: [] }]
 *     parameters:
 *       - in: path
 *         name: name
 *         required: true
 *         schema: { type: string }
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [username]
 *             properties:
 *               username: { type: string }
 *     responses:
 *       200: { description: Member added }
 *       400: { description: Already a member, or no username }
 *       403: { description: Moderator permission required }
 *       404: { description: Community or user not found }
 */
router.post('/:name/members', requireCommunityModerator, addMember);

/**
 * @openapi
 * /communities/{name}/moderators/{userId}:
 *   delete:
 *     summary: Remove a moderator (creator only)
 *     tags: [Moderation]
 *     security: [{ cookieAuth: [] }]
 *     parameters:
 *       - in: path
 *         name: name
 *         required: true
 *         schema: { type: string }
 *       - in: path
 *         name: userId
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200: { description: Moderator removed }
 *       403: { description: Creator permission required }
 */
router.delete('/:name/moderators/:userId', removeModerator);

/**
 * @openapi
 * /communities/{name}:
 *   patch:
 *     summary: Edit a community (moderator only)
 *     tags: [Moderation]
 *     security: [{ cookieAuth: [] }]
 *     parameters:
 *       - in: path
 *         name: name
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200: { description: Community updated }
 *       403: { description: Moderator permission required }
 */
router.patch('/:name', requireCommunityModerator, updateCommunity);

/**
 * @openapi
 * /communities/{name}:
 *   delete:
 *     summary: Delete a community (moderator only)
 *     tags: [Moderation]
 *     security: [{ cookieAuth: [] }]
 *     parameters:
 *       - in: path
 *         name: name
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       204: { description: Community deleted }
 *       403: { description: Moderator permission required }
 */
router.delete('/:name', requireCommunityModerator, deleteCommunity);

module.exports = router;
