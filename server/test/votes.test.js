// Concurrent voting test (Member 3).
// Sends many votes AT THE SAME TIME and checks the score is still correct.
// Run it with: npm run test:votes
// It uses a separate database ("reddit-clone-test"), so the real data is never touched.
require("dotenv").config();
require("node:dns").setServers(["8.8.8.8", "1.1.1.1"]); // same DNS fix as config/db.js

const { test, before, after } = require("node:test");
const assert = require("node:assert");
const mongoose = require("mongoose");
const Post = require("../src/models/Post");
const Vote = require("../src/models/Vote");
const { castVote } = require("../src/services/votes");

let post;

// n fake user ids (votes only store the id, so we don't need real accounts)
function makeUsers(n) {
  const users = [];
  for (let i = 0; i < n; i++) users.push(new mongoose.Types.ObjectId());
  return users;
}

// The score must always equal the sum of all the votes saved for the post
async function checkScore(expected) {
  const fresh = await Post.findById(post._id);
  const votes = await Vote.find({ post: post._id });
  const sum = votes.reduce((total, vote) => total + vote.value, 0);

  assert.strictEqual(fresh.score, expected, "score is wrong");
  assert.strictEqual(fresh.score, sum, "score does not match the saved votes");
}

before(async () => {
  await mongoose.connect(process.env.MONGO_URI, { dbName: "reddit-clone-test" });
  await Vote.init(); // make sure the unique {user, post} index exists before the test
  post = await Post.create({
    title: "Concurrent votes test",
    author: new mongoose.Types.ObjectId(),
    community: new mongoose.Types.ObjectId(),
  });
});

after(async () => {
  await Vote.deleteMany({ post: post._id });
  await Post.deleteOne({ _id: post._id });
  await mongoose.disconnect();
});

const upUsers = makeUsers(30);
const downUsers = makeUsers(20);

test("50 users vote at the same time", async () => {
  // Promise.all starts all 50 votes together, it doesn't wait for one before the next
  await Promise.all([
    ...upUsers.map((user) => castVote(user, post._id, 1)),
    ...downUsers.map((user) => castVote(user, post._id, -1)),
  ]);

  await checkScore(30 - 20);
  assert.strictEqual(await Vote.countDocuments({ post: post._id }), 50);
});

test("users switch and remove votes at the same time", async () => {
  // 10 upvoters switch to downvote, 10 upvoters remove their vote, 10 downvoters switch to upvote
  await Promise.all([
    ...upUsers.slice(0, 10).map((user) => castVote(user, post._id, -1)),
    ...upUsers.slice(10, 20).map((user) => castVote(user, post._id, 0)),
    ...downUsers.slice(0, 10).map((user) => castVote(user, post._id, 1)),
  ]);

  // up: 10 (left) + 10 (switched from down) = 20, down: 10 (switched from up) + 10 (left) = 20
  await checkScore(20 - 20);
  assert.strictEqual(await Vote.countDocuments({ post: post._id }), 40);
});

test("one user clicks many times at once: still only one vote", async () => {
  const user = new mongoose.Types.ObjectId();
  const before = (await Post.findById(post._id)).score;

  // The same user sends 10 votes together (like double-clicking very fast)
  const values = [1, 1, -1, 1, -1, -1, 1, 1, -1, 1];
  await Promise.all(values.map((value) => castVote(user, post._id, value)));

  const votes = await Vote.find({ user, post: post._id });
  assert.strictEqual(votes.length, 1, "the user has more than one vote");

  // Whichever vote finished last wins, and the score counts it only once
  await checkScore(before + votes[0].value);
});
