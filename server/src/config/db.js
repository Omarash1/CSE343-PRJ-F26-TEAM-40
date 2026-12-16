const mongoose = require("mongoose");

// Use public DNS servers: some home routers can't answer MongoDB Atlas "+srv" lookups
require("dns").setServers(["8.8.8.8", "1.1.1.1"]);

async function connectDB() {
  const uri = process.env.MONGO_URI;

  if (!uri) {
    console.error("MONGO_URI is missing. Copy server/.env.example to server/.env and fill it in.");
    return;
  }

  try {
    await mongoose.connect(uri);
    console.log("MongoDB connected");
  } catch (err) {
    console.error("MongoDB connection failed:", err.message);
  }
}

module.exports = connectDB;
