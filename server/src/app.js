const express = require("express");
const cors = require("cors");
const cookieParser = require("cookie-parser");
const path = require("path");
const swaggerUi = require("swagger-ui-express");
const swaggerSpec = require("./docs/swagger");

const healthRoutes = require("./routes/health");
const authRoutes = require("./routes/auth");
const userRoutes = require("./routes/users");
const postRoutes = require("./routes/posts");
const communityRoutes = require("./routes/communities");
const voteRoutes = require("./routes/votes");
const commentRoutes = require("./routes/comments");
const searchRoutes = require("./routes/search");
const summaryRoutes = require("./routes/summary");
const chatRoutes = require("./routes/chat");
const imageRoutes = require("./routes/images");
const notificationRoutes = require("./routes/notifications");
const app = express();

// On a hosting service (Render) requests come through a proxy. This lets the
// login rate limiter see the real visitor's IP instead of the proxy's.
if (process.env.NODE_ENV === "production") app.set("trust proxy", 1);


app.use(cors({ origin: process.env.CLIENT_URL, credentials: true }));
app.use(express.json());
app.use(cookieParser());


// Post images saved in the database, e.g. /api/uploads/images/<id>
app.use("/api/uploads/images", imageRoutes);
// Older post images that were saved as files before
app.use("/api/uploads", express.static(path.join(__dirname, "../uploads")));

// API docs (Swagger)
app.use("/api/docs", swaggerUi.serve, swaggerUi.setup(swaggerSpec));


app.use("/api/health", healthRoutes);
app.use("/api/auth", authRoutes);                // Member 1 authorization
app.use("/api/users", userRoutes);               // Member 1 profiles
app.use("/api/posts", postRoutes);               // Member 2
app.use("/api", voteRoutes);                     // Member 3: PUT /api/posts/:id/vote
app.use("/api", commentRoutes);                  // Member 3: comments and replies
app.use("/api/communities", communityRoutes);    // Member 4
app.use("/api/search", searchRoutes);            // Member 5
app.use("/api/summary", summaryRoutes);          // Member 5
app.use("/api/chat", chatRoutes);                // Member 5
app.use("/api/notifications", notificationRoutes); // Member 5


// Production: this server also sends the built React app (client/dist),
// so the whole site runs as one service on one address.
if (process.env.NODE_ENV === "production") {
  const clientDist = path.join(__dirname, "../../client/dist");
  app.use(express.static(clientDist));
  // Any other page (like /r/gaming) gets index.html, and React Router shows the right page
  app.use((req, res, next) => {
    if (req.method !== "GET" || req.path.startsWith("/api")) return next();
    res.sendFile(path.join(clientDist, "index.html"));
  });
}

app.use((req, res) => {
  res.status(404).json({ message: "Route not found" });
});


app.use((err, req, res, next) => {
  console.error(err);
  res.status(err.status || 500).json({ message: err.message || "Server error" });
});

module.exports = app;
