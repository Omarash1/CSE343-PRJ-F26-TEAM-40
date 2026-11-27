// TEMPORARY fake auth so everyone can build their routes from day 1.
// Member 1 replaces the body of this function with real JWT checking
// (read the token from the httpOnly cookie, verify it, set req.user).
// Other members only ever use `requireAuth` and `req.user`, so nothing else changes.
//
// For now: send a header `x-user-id: <a User _id>` from Postman / Swagger.
function requireAuth(req, res, next) {
  const userId = req.header("x-user-id");

  if (!userId) {
    return res.status(401).json({ message: "Not logged in" });
  }

  req.user = { id: userId };
  next();
}

module.exports = { requireAuth };
