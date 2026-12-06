// Fills the database with test posts, so the feed has enough posts to test
// sorting (New / Top / Hot) and loading more pages.
//
//   npm run seed          -> creates r/testcommunity with 60 posts
//   npm run seed -- clear -> deletes r/testcommunity and its posts
require("dotenv").config();
// Use public DNS servers: some home routers can't answer MongoDB Atlas "+srv" lookups
require("dns").setServers(["8.8.8.8", "1.1.1.1"]);
const mongoose = require("mongoose");
const Post = require("../models/Post");
const Community = require("../models/Community");
const { hotScore } = require("../utils/hot");

const COMMUNITY_NAME = "testcommunity";
const FAKE_USER_ID = "64b000000000000000000001"; // same id we use with x-user-id
const POST_COUNT = 60;

async function main() {
  await mongoose.connect(process.env.MONGO_URI);

  if (process.argv.includes("clear")) {
    const community = await Community.findOne({ name: COMMUNITY_NAME });
    if (community) {
      const { deletedCount } = await Post.deleteMany({ community: community._id });
      await community.deleteOne();
      console.log(`Deleted r/${COMMUNITY_NAME} and ${deletedCount} posts`);
    } else {
      console.log("Nothing to delete");
    }
    return;
  }

  let community = await Community.findOne({ name: COMMUNITY_NAME });
  if (!community) {
    community = await Community.create({
      name: COMMUNITY_NAME,
      description: "Test posts for the feed",
      creator: FAKE_USER_ID,
    });
  }

  const posts = [];
  for (let i = 1; i <= POST_COUNT; i++) {
    // Spread the posts over the last 10 days, with random scores,
    // so New, Top and Hot each give a different order
    const createdAt = new Date(Date.now() - Math.random() * 10 * 24 * 3600 * 1000);
    const score = Math.floor(Math.random() * 500) - 50;
    posts.push({
      title: `Test post number ${i}`,
      body: `This is test post ${i}, created to test the feed.`,
      author: FAKE_USER_ID,
      community: community._id,
      score,
      hotScore: hotScore(score, createdAt),
      createdAt,
      updatedAt: createdAt,
    });
  }

  // timestamps: false so MongoDB keeps our createdAt instead of "now"
  await Post.insertMany(posts, { timestamps: false });
  console.log(`Created ${POST_COUNT} posts in r/${COMMUNITY_NAME} (id ${community._id})`);
}

main()
  .catch((err) => console.error(err))
  .finally(() => mongoose.disconnect());