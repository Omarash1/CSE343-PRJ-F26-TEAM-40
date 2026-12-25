const express = require("express");
const { register, login, getMe, logout, refresh, googleLogin } = require("../controllers/authController");
const { requireAuth } = require("../middleware/auth");
const { rateLimit } = require("express-rate-limit");

const router = express.Router();

// Allow at most 5 login attempts per 15 minutes from the same IP
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,   // 15 minutes, in milliseconds
  limit: 5,                   // max attempts in that window
  message: { message: "Too many login attempts, try again in 15 minutes" },
});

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
 *       201: { description: "Account created, cookies set" }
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
 *       200: { description: "Logged in, cookies set" }
 *       400: { description: Missing fields }
 *       401: { description: Wrong email/username or password }
 *       429: { description: Too many login attempts }
 */
router.post("/login", loginLimiter, login);

/**
 * @openapi
 * /auth/google:
 *   post:
 *     summary: Log in or sign up with Google (sets the auth cookies)
 *     tags: [Auth]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [credential]
 *             properties:
 *               credential: { type: string, description: The Google ID token }
 *     responses:
 *       200: { description: Logged in }
 *       400: { description: Missing token }
 *       401: { description: Invalid Google token }
 */
router.post("/google", googleLogin);

/**
 * @openapi
 * /auth/me:
 *   get:
 *     summary: Get the logged-in user
 *     tags: [Auth]
 *     security: [{ cookieAuth: [] }]
 *     responses:
 *       200: { description: The logged-in user }
 *       401: { description: "Not logged in, or token invalid/expired" }
 */
router.get("/me", requireAuth, getMe);

/**
 * @openapi
 * /auth/refresh:
 *   post:
 *     summary: Get new tokens using the refresh token cookie
 *     tags: [Auth]
 *     responses:
 *       200: { description: New cookies set }
 *       401: { description: "Missing, invalid, expired or already-used refresh token" }
 */

/**
 * @openapi
 * /auth/logout:
 *   post:
 *     summary: Log out (revokes the refresh token and clears the cookies)
 *     tags: [Auth]
 *     responses:
 *       200: { description: Logged out }
 */
router.post("/logout", logout);
router.post("/refresh", refresh);

module.exports = router;
