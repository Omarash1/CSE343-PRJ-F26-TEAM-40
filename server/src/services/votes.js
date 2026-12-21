const mongoose = require("mongoose");
const Vote = require("../models/Vote");
const Post = require("../models/Post");
const { hotScore } = require("../utils/hot");

function fail(message, status) {
  const err = new Error(message);
  err.status = status;
  return err;
}

// Sets this user's vote on a post: 1 = upvote, -1 = downvote, 0 = remove the vote.
// Everything runs inside ONE transaction (ACID):
//   1. read the user's old vote
//   2. save the new vote (or delete it)
//   3. change the post's score by the difference, with $inc
// If two votes touch the same post or the same vote at the same moment, MongoDB
// sees a "write conflict", cancels one transaction, and withTransaction() runs it
// again from step 1 with the fresh data. So the score is never counted wrong.
async function castVote(userId, postId, value) {
  const session = await mongoose.startSession();

  try {
    let result;

    await session.withTransaction(async () => {
      const post = await Post.findById(postId).session(session);
      if (!post || post.isDeleted || post.isRemoved) throw fail("Post not found", 404);

      const oldVote = await Vote.findOne({ user: userId, post: postId }).session(session);
      const oldValue = oldVote ? oldVote.value : 0;

      if (value === 0) {
        await Vote.deleteOne({ user: userId, post: postId }, { session });
      } else {
        // upsert: update the vote if it exists, create it if not
        await Vote.updateOne({ user: userId, post: postId }, { value }, { upsert: true, session });
      }

      // e.g. old +1, new -1 -> score changes by -2
      const change = value - oldValue;
      const updated = await Post.findByIdAndUpdate(
        postId,
        { $inc: { score: change } },
        { returnDocument: "after", session }
      );

      // "Hot" sorting depends on the score, so update it too (Member 2's formula)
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

// Adds myVote (1, -1 or 0) to each post, so the arrows show the user's vote.
// posts are plain objects. One query for the whole page of posts.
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
