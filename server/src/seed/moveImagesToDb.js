// One-time script: moves post images that were saved as files (server/uploads/posts)
// into MongoDB, so every teammate and the deployed site can see them.
// Run it on the laptop that uploaded the images:  npm run move-images
require("dotenv").config();
require("node:dns").setServers(["8.8.8.8", "1.1.1.1"]); // same DNS fix as config/db.js

const fs = require("fs");
const path = require("path");
const mongoose = require("mongoose");
const Post = require("../models/Post");
const Image = require("../models/Image");

const UPLOAD_DIR = path.join(__dirname, "../../uploads/posts");
const TYPES = { ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".png": "image/png", ".gif": "image/gif", ".webp": "image/webp" };

async function main() {
  await mongoose.connect(process.env.MONGO_URI);

  const posts = await Post.find({ imageUrl: { $regex: "^/api/uploads/posts/" } });
  console.log(`${posts.length} post(s) still use an image file`);

  let moved = 0;
  for (const post of posts) {
    const fileName = path.basename(post.imageUrl);
    const filePath = path.join(UPLOAD_DIR, fileName);

    if (!fs.existsSync(filePath)) {
      console.log(`  skipped "${post.title}": ${fileName} is not on this laptop`);
      continue;
    }

    const image = await Image.create({
      data: fs.readFileSync(filePath),
      contentType: TYPES[path.extname(fileName).toLowerCase()] || "image/jpeg",
      uploader: post.author,
    });
    await Post.updateOne({ _id: post._id }, { imageUrl: "/api/uploads/images/" + image._id });
    console.log(`  moved "${post.title}"`);
    moved++;
  }

  console.log(`Done: ${moved} moved`);
  await mongoose.disconnect();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
