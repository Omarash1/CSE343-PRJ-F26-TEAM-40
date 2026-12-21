// demo data so the site doesn't look empty
// npm run seed:demo / npm run seed:demo:remove
// demo users have emails ending in @demo-seed.example, that's how we find them to remove
// set DEMO_PASSWORD in .env if you want to log in as one
require("dotenv").config();
require("node:dns").setServers(["8.8.8.8", "1.1.1.1"]);

const crypto = require("crypto");
const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const User = require("../models/User");
const Community = require("../models/Community");
const Post = require("../models/Post");
const Comment = require("../models/Comment");
const Vote = require("../models/Vote");
const Image = require("../models/Image");
const { hotScore } = require("../utils/hot");
const { communities, users, posts } = require("./demoContent");
const { images } = require("./demoImages");

const DEMO_EMAIL = "@demo-seed.example";
const HOUR = 60 * 60 * 1000;
const now = Date.now();

// seeded random so every run gives the same votes
function makeRandom(seed) {
  return function () {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const random = makeRandom(40);

async function removeDemo() {
  const demoUsers = await User.find({ email: { $regex: DEMO_EMAIL.replace(".", "\\.") + "$" } }).select("_id");
  const userIds = demoUsers.map((u) => u._id);
  const demoCommunities = await Community.find({ creator: { $in: userIds } }).select("_id");
  const communityIds = demoCommunities.map((c) => c._id);
  const demoPosts = await Post.find({ $or: [{ author: { $in: userIds } }, { community: { $in: communityIds } }] }).select("_id");
  const postIds = demoPosts.map((p) => p._id);

  const db = mongoose.connection.db;
  const removed = {
    comments: (await Comment.deleteMany({ $or: [{ post: { $in: postIds } }, { author: { $in: userIds } }] })).deletedCount,
    votes: (await Vote.deleteMany({ $or: [{ post: { $in: postIds } }, { user: { $in: userIds } }] })).deletedCount,
    images: (await Image.deleteMany({ uploader: { $in: userIds } })).deletedCount,
    summaries: (await db.collection("summaries").deleteMany({ post: { $in: postIds } })).deletedCount,
    saved: (await db.collection("savedposts").deleteMany({ post: { $in: postIds } })).deletedCount,
    notifications: (await db.collection("notifications").deleteMany({ $or: [{ actor: { $in: userIds } }, { recipient: { $in: userIds } }, { post: { $in: postIds } }] })).deletedCount,
    messages: (await db.collection("messages").deleteMany({ $or: [{ sender: { $in: userIds } }, { recipient: { $in: userIds } }] })).deletedCount,
    posts: (await Post.deleteMany({ _id: { $in: postIds } })).deletedCount,
    communities: (await Community.deleteMany({ _id: { $in: communityIds } })).deletedCount,
    users: (await User.deleteMany({ _id: { $in: userIds } })).deletedCount,
  };
  console.log("Removed demo data:", removed);
}

async function addDemo() {
  // ---- users ----
  const password = process.env.DEMO_PASSWORD || crypto.randomBytes(16).toString("hex");
  const hash = await bcrypt.hash(password, 10);
  const userId = {};
  const userDocs = users.map((username, i) => {
    const _id = new mongoose.Types.ObjectId();
    userId[username] = _id;
    const created = new Date(now - (40 + i) * 24 * HOUR);
    return { _id, username, email: username + DEMO_EMAIL, password: hash, displayName: "", bio: "", avatarUrl: "", createdAt: created, updatedAt: created };
  });
  await User.collection.insertMany(userDocs);

  // ---- communities ----
  const communityId = {};
  const communityDocs = communities.map((c, i) => {
    const _id = new mongoose.Types.ObjectId();
    communityId[c.name] = _id;
    const active = new Set();
    posts.filter((p) => p.c === c.name).forEach((p) => {
      active.add(p.by);
      const walk = (list) => list.forEach(([by, , replies]) => { active.add(by); walk(replies); });
      walk(p.comments);
    });
    users.forEach((u) => { if (random() < 0.3) active.add(u); });
    const creator = posts.find((p) => p.c === c.name).by;
    const members = [...active].map((u) => userId[u]);
    const created = new Date(now - (30 + i) * 24 * HOUR);
    return {
      _id, name: c.name, description: c.description, creator: userId[creator], isPrivate: false,
      members, moderators: [userId[creator]], joinRequests: [], memberCount: members.length,
      createdAt: created, updatedAt: created,
    };
  });
  await Community.collection.insertMany(communityDocs);

  // ---- images ----
  const imageId = {};
  const imageDocs = posts.filter((p) => p.type === "image").map((p) => {
    const _id = new mongoose.Types.ObjectId();
    imageId[p.image] = _id;
    const created = new Date(now - p.hours * HOUR);
    return { _id, data: Buffer.from(images[p.image]), contentType: "image/svg+xml", uploader: userId[p.by], createdAt: created, updatedAt: created };
  });
  await Image.collection.insertMany(imageDocs);

  // ---- posts, their comments and votes ----
  const postDocs = [];
  const commentDocs = [];
  const voteDocs = [];

  for (const p of posts) {
    const _id = new mongoose.Types.ObjectId();
    const created = new Date(now - p.hours * HOUR);

    let count = 0;
    let minutes = 5;
    const addComments = (list, parent) => {
      for (const [by, text, replies] of list) {
        const commentId = new mongoose.Types.ObjectId();
        minutes += 3 + Math.floor(random() * 40);
        const at = new Date(Math.min(created.getTime() + minutes * 60 * 1000, now - 60 * 1000));
        commentDocs.push({ _id: commentId, post: _id, author: userId[by], parent, body: text, isDeleted: false, isRemoved: false, createdAt: at, updatedAt: at });
        count++;
        addComments(replies, commentId);
      }
    };
    addComments(p.comments, null);

    // votes (score = sum of votes)
    let score = 0;
    for (const u of users) {
      if (u === p.by) continue;
      const r = random();
      let value = 0;
      if (r < p.pop * 0.85) value = 1;
      else if (r > 0.94) value = -1;
      if (value) {
        voteDocs.push({ _id: new mongoose.Types.ObjectId(), user: userId[u], post: _id, value, createdAt: created, updatedAt: created });
        score += value;
      }
    }
    voteDocs.push({ _id: new mongoose.Types.ObjectId(), user: userId[p.by], post: _id, value: 1, createdAt: created, updatedAt: created });
    score += 1;

    postDocs.push({
      _id, title: p.title, type: p.type,
      body: p.body || "",
      ...(p.type === "image" ? { imageUrl: "/api/uploads/images/" + imageId[p.image] } : {}),
      ...(p.type === "link" ? { linkUrl: p.link } : {}),
      author: userId[p.by], community: communityId[p.c],
      score, commentCount: count, hotScore: hotScore(score, created),
      isDeleted: false, isRemoved: false, createdAt: created, updatedAt: created,
    });
  }

  await Post.collection.insertMany(postDocs);
  await Comment.collection.insertMany(commentDocs);
  await Vote.collection.insertMany(voteDocs);

  console.log(`Added ${userDocs.length} users, ${communityDocs.length} communities, ${postDocs.length} posts, ${commentDocs.length} comments, ${voteDocs.length} votes, ${imageDocs.length} images`);
  if (!process.env.DEMO_PASSWORD) console.log("Demo users got a random password. Set DEMO_PASSWORD in .env before seeding to log in as one.");
}

async function main() {
  await mongoose.connect(process.env.MONGO_URI);

  if (process.argv.includes("--remove")) {
    await removeDemo();
  } else if (await User.exists({ email: { $regex: DEMO_EMAIL.replace(".", "\\.") + "$" } })) {
    console.log("The demo data is already there, nothing was changed.");
    console.log("To start over, run: npm run seed:demo:remove  then  npm run seed:demo");
  } else {
    await addDemo();
  }

  await mongoose.disconnect();
}

main().catch(async (err) => {
  console.error(err);
  await mongoose.disconnect();
  process.exit(1);
});
