import dns from "node:dns";
import mongoose from "mongoose";

// Some home routers answer MongoDB's SRV lookup incorrectly (querySrv EBADRESP),
// so we tell Node to use public DNS servers instead.
dns.setServers(["8.8.8.8", "1.1.1.1"]);

export async function connectDB() {
  await mongoose.connect(process.env.MONGO_URI);
  console.log("MongoDB connected");
}
