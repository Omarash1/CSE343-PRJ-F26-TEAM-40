const express = require("express");
const cors = require("cors");
const cookieParser = require("cookie-parser");
const swaggerUi = require("swagger-ui-express");
const swaggerSpec = require("./docs/swagger");

const healthRoutes = require("./routes/health");
const authRoutes = require("./routes/auth");
const userRoutes = require("./routes/users");

const app = express();

// Middleware: runs before every route
app.use(cors({ origin: process.env.CLIENT_URL, credentials: true }));
app.use(express.json());
app.use(cookieParser());

// API docs (Swagger)
app.use("/api/docs", swaggerUi.serve, swaggerUi.setup(swaggerSpec));

// Routes: each member mounts their own router here
app.use("/api/health", healthRoutes);
app.use("/api/auth", authRoutes);                  // Member 1 authorization
app.use("/api/users", userRoutes);                 // Member 1 profiles
// app.use("/api/posts", postRoutes);              // Member 2
// app.use("/api/comments", commentRoutes);        // Member 3
// app.use("/api/communities", communityRoutes);   // Member 4
// app.use("/api/search", searchRoutes);           // Member 5

// Unknown route
app.use((req, res) => {
  res.status(404).json({ message: "Route not found" });
});

// Any error thrown in a route ends up here
app.use((err, req, res, next) => {
  console.error(err);
  res.status(err.status || 500).json({ message: err.message || "Server error" });
});

module.exports = app;
