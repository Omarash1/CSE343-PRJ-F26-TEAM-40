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
const notificationRoutes = require("./routes/notifications");
const app = express();


app.use(cors({ origin: process.env.CLIENT_URL, credentials: true }));
app.use(express.json());
app.use(cookieParser());


// Uploaded images (post images), e.g. /api/uploads/posts/123-abc.png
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


app.use((req, res) => {
  res.status(404).json({ message: "Route not found" });
});


app.use((err, req, res, next) => {
  console.error(err);
  res.status(err.status || 500).json({ message: err.message || "Server error" });
});

module.exports = app;
