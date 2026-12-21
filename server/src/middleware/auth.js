const jwt = require("jsonwebtoken");

// Protects private routes. Reads the access token from the httpOnly cookie,
// checks it, and sets req.user = { id } for the route that runs next.
// Other members only use `requireAuth` and `req.user`.
function requireAuth(req, res, next) {
  const token = req.cookies.accessToken;

  if (!token) {
    return res.status(401).json({ message: "Not logged in" });
  }

  try {
    const data = jwt.verify(token, process.env.JWT_ACCESS_SECRET);
    req.user = { id: data.userId };
    next();
  } catch (err) {
    return res.status(401).json({ message: "Invalid or expired token" });
  }
}

// Like requireAuth, but never blocks: a logged-in user gets req.user, a guest still gets in.
// For pages anyone can read (a community page), where we still want to know who is asking.
function optionalAuth(req, res, next) {
  try {
    const data = jwt.verify(req.cookies.accessToken, process.env.JWT_ACCESS_SECRET);
    req.user = { id: data.userId };
  } catch (err) {
    // no cookie or an expired one: continue as a guest
  }
  next();
}

module.exports = { requireAuth, optionalAuth };
