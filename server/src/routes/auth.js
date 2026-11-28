const express = require("express");
const { register, login, getMe } = require("../controllers/authController");
const { requireAuth } = require("../middleware/auth");

const router = express.Router();

/**
 * @openapi
 * /auth/register:
 *   post:
 *     summary: Create an account (also logs the user in by setting the auth cookies)
 *     tags: [Auth]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [username, email, password]
 *             properties:
 *               username: { type: string, example: omar_test }
 *               email: { type: string, example: omar@test.com }
 *               password: { type: string, minLength: 8, example: secret123 }
 *     responses:
 *       201: { description: Account created, cookies set }
 *       400: { description: Missing or invalid fields }
 *       409: { description: Username or email already taken }
 */
router.post("/register", register);

/**
 * @openapi
 * /auth/login:
 *   post:
 *     summary: Log in with email or username (sets the auth cookies)
 *     tags: [Auth]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [emailOrUsername, password]
 *             properties:
 *               emailOrUsername: { type: string, example: omar_test }
 *               password: { type: string, example: secret123 }
 *     responses:
 *       200: { description: Logged in, cookies set }
 *       400: { description: Missing fields }
 *       401: { description: Wrong email/username or password }
 */
router.post("/login", login);

/**
 * @openapi
 * /auth/me:
 *   get:
 *     summary: Get the logged-in user
 *     tags: [Auth]
 *     security: [{ cookieAuth: [] }]
 *     responses:
 *       200: { description: The logged-in user }
 *       401: { description: Not logged in, or token invalid/expired }
 */
router.get("/me", requireAuth, getMe);

module.exports = router;
