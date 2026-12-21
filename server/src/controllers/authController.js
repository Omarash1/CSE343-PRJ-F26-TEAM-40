const bcrypt = require("bcryptjs");
const User = require("../models/User");
const { setAuthCookies, hashToken } = require("../utils/tokens");
const jwt = require("jsonwebtoken");
const { OAuth2Client } = require("google-auth-library");

const googleClient = new OAuth2Client();

const SALT_ROUNDS = 10;

function toPublicUser(user) {
  return {
    id: user._id,
    username: user.username,
    email: user.email,
  };
}


async function startSession(res, userId) {
  const refreshToken = setAuthCookies(res, userId);
  await User.findByIdAndUpdate(userId, { refreshToken: hashToken(refreshToken) });
}

async function register(req, res) {
  try {
    const { username, email, password } = req.body;

    if (!username || !email || !password) {
      return res.status(400).json({ message: "Username, email and password are required" });
    }

    if (password.length < 8) {
      return res.status(400).json({ message: "Password must be at least 8 characters" });
    }

    const hashedPassword = await bcrypt.hash(password, SALT_ROUNDS);

    const user = await User.create({
      username,
      email,
      password: hashedPassword,
    });

    await startSession(res, user._id.toString());

    res.status(201).json({ user: toPublicUser(user) });
  } catch (err) {
    if (err.code === 11000) {
      const field = Object.keys(err.keyPattern)[0];
      return res.status(409).json({ message: `That ${field} is already taken` });
    }

    if (err.name === "ValidationError") {
      const firstError = Object.values(err.errors)[0];
      return res.status(400).json({ message: firstError.message });
    }

    console.error("Register error:", err);
    res.status(500).json({ message: "Something went wrong" });
  }
}

async function login(req, res) {
  try {
    const { emailOrUsername, password } = req.body;

    if (!emailOrUsername || !password) {
      return res.status(400).json({ message: "Email/username and password are required" });
    }

    const value = emailOrUsername.trim();

    const user = await User.findOne({
      $or: [{ email: value.toLowerCase() }, { username: value }],
    }).select("+password");

    if (!user || !user.password) {
      return res.status(401).json({ message: "Invalid email/username or password" });
    }

    const passwordMatches = await bcrypt.compare(password, user.password);

    if (!passwordMatches) {
      return res.status(401).json({ message: "Invalid email/username or password" });
    }

    await startSession(res, user._id.toString());

    res.json({ user: toPublicUser(user) });
  } catch (err) {
    console.error("Login error:", err);
    res.status(500).json({ message: "Something went wrong" });
  }
}

async function googleLogin(req, res) {
  try {
    const { credential } = req.body;

    if (!credential) {
      return res.status(400).json({ message: "Google token is required" });
    }

    // Check the token is really from Google and made for OUR app
    const ticket = await googleClient.verifyIdToken({
      idToken: credential,
      audience: process.env.GOOGLE_CLIENT_ID,
    });
    const { sub, email, email_verified } = ticket.getPayload();

    if (!email_verified) {
      return res.status(401).json({ message: "Google email is not verified" });
    }

    // Case A: signed in with Google before
    let user = await User.findOne({ googleId: sub });

    // Case B: has a normal account with the same email → link it.
    // We never checked who owns that email at sign up, so the old password is
    // removed: only the real owner (proved by Google) can log in from now on.
    if (!user) {
      user = await User.findOneAndUpdate(
        { email },
        { $set: { googleId: sub }, $unset: { password: "" } },
        { returnDocument: "after" }
      );
    }

    // Case C: brand new → create a user (no password)
    if (!user) {
      const name = email.split("@")[0].replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 15);
      const username = name + Math.floor(1000 + Math.random() * 9000);
      user = await User.create({ username, email, googleId: sub });
    }

    await startSession(res, user._id.toString());

    res.json({ user: toPublicUser(user) });
  } catch (err) {
    console.error("Google login error:", err);
    res.status(401).json({ message: "Google sign-in failed" });
  }
}

async function getMe(req, res) {
  try {
    const user = await User.findById(req.user.id);

    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    res.json({ user: toPublicUser(user) });
  } catch (err) {
    console.error("GetMe error:", err);
    res.status(500).json({ message: "Something went wrong" });
  }
}

async function logout(req, res) {
  try {
    const token = req.cookies.refreshToken;

    if (token) {
      await User.updateOne({ refreshToken: hashToken(token) }, { refreshToken: null });
    }

    res.clearCookie("accessToken");
    res.clearCookie("refreshToken", { path: "/api/auth" });

    res.json({ message: "Logged out" });
  } catch (err) {
    console.error("Logout error:", err);
    res.status(500).json({ message: "Something went wrong" });
  }
}

async function refresh(req,res)
{
  const token =req.cookies.refreshToken;

  if(!token){
    return res.status(401).json({ message: "No refresh token"});
  }

  try {
    const data = jwt.verify(token,process.env.JWT_REFRESH_SECRET);
    const user = await
    User.findById(data.userId).select("+refreshToken");

    if(!user || user.refreshToken !== hashToken(token)){
      return res.status(401).json({
        message: "Refresh token is no longer valid"
      });
    }

    await startSession(res,user._id.toString());
    res.json({user: toPublicUser(user)});
  } catch (err) {
    return res.status(401).json({ message:
      "Invalid or expired refresh token"
    });
  }
}

module.exports = { register, login, getMe, logout, refresh, googleLogin };
