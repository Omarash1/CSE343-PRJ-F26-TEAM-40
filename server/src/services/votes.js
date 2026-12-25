const mongoose = require("mongoose");
const Vote = require("../models/Vote");
const Post = require("../models/Post");
const Community = require("../models/Community");
const { hotScore } = require("../utils/hot");

function fail(message, status) {
  const err = new Error(message);
  err.status = status;
  return err;
}

// value: 1 up, -1 down, 0 remove
// all inside one transaction so two votes at the same time can't mess up the score
// (withTransaction retries if there's a write conflict)
async function castVote(userId, postId, value) {
  const session = await mongoose.startSession();

  try {
    let result;

    await session.withTransaction(async () => {
      const post = await Post.findById(postId).session(session);
      if (!post || post.isDeleted || post.isRemoved) throw fail("Post not found", 404);

      // only members can vote in a private community
      const community = await Community.findById(post.community).session(session);
      if (community && community.isPrivate && !community.members.some((member) => member.equals(userId))) {
        throw fail("This post is in a private community", 403);
      }

      const oldVote = await Vote.findOne({ user: userId, post: postId }).session(session);
      const oldValue = oldVote ? oldVote.value : 0;

      if (value === 0) {
        await Vote.deleteOne({ user: userId, post: postId }, { session });
      } else {
        // upsert = update or create
        await Vote.updateOne({ user: userId, post: postId }, { value }, { upsert: true, session });
      }

      // up -> down = -2
      const change = value - oldValue;
      const updated = await Post.findByIdAndUpdate(
        postId,
        { $inc: { score: change } },
        { returnDocument: "after", session }
      );

      // hotScore depends on score
      await Post.updateOne(
        { _id: postId },
        { hotScore: hotScore(updated.score, updated.createdAt) },
        { session }
      );

      result = { score: updated.score, myVote: value };
    });

    return result;
  } finally {
    await session.endSession();
  }
}

// adds myVote to each post so the arrows are colored right
async function addMyVotes(posts, userId) {
  if (!userId || posts.length === 0) {
    return posts.map((post) => ({ ...post, myVote: 0 }));
  }

  const votes = await Vote.find({ user: userId, post: { $in: posts.map((post) => post._id) } });

  const myVotes = {};
  votes.forEach((vote) => {
    myVotes[vote.post] = vote.value;
  });

  return posts.map((post) => ({ ...post, myVote: myVotes[post._id] || 0 }));
}

module.exports = { castVote, addMyVotes };
