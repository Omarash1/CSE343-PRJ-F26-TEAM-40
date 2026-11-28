import jwt from "jsonwebtoken";

export function requireAuth(req, res, next) {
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