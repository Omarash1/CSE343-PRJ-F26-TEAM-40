const express = require("express");
const cors = require("cors"); // checks who is allowed to access the server and blocks others
const swaggerUi = require("swagger-ui-express");
const swaggerSpec = require("./docs/swagger");

const healthRoutes = require("./routes/health");// check if the server is alive 
const searchRoutes = require("./routes/search");
const summaryRoutes = require("./routes/summary");
const chatRoutes = require("./routes/chat");
const notificationRoutes = require("./routes/notifications");
const app = express();


app.use(cors({ origin: process.env.CLIENT_URL, credentials: true }));
app.use(express.json());


app.use("/api/docs", swaggerUi.serve, swaggerUi.setup(swaggerSpec));


app.use("/api/health", healthRoutes);
// app.use("/api/auth", authRoutes);               // Member 1
// app.use("/api/posts", postRoutes);              // Member 2
// app.use("/api/comments", commentRoutes);        // Member 3
// app.use("/api/communities", communityRoutes);   // Member 4
 app.use("/api/search", searchRoutes);           
app.use("/api/summary", summaryRoutes);          // Member 5 
app.use("/api/chat", chatRoutes);
app.use("/api/notifications", notificationRoutes);

app.use((req, res) => {
  res.status(404).json({ message: "Route not found" });
});


app.use((err, req, res, next) => {
  console.error(err);
  res.status(err.status || 500).json({ message: err.message || "Server error" });
});

module.exports = app;
