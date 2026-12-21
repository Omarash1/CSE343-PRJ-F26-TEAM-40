const dns = require("node:dns");
const mongoose = require("mongoose");

// Some home routers answer MongoDB's SRV lookup incorrectly (querySrv EBADRESP),
// so we tell Node to use public DNS servers instead.
dns.setServers(["8.8.8.8", "1.1.1.1"]);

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
