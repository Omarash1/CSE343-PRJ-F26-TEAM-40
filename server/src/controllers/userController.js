const User = require("../models/User");
const Comment = require("../models/Comment");

function displayProfile(user) {
  return {
    username: user.username,
    displayName: user.displayName,
    bio: user.bio,
    avatarUrl: user.avatarUrl,
    createdAt: user.createdAt
  };
}

async function viewProfile(req, res) {
  try {
    const user = await User.findOne({ username: req.params.username });

    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    res.json({ user: displayProfile(user) });
  } catch (err) {
    console.error("wont be able to view profile", err);
    res.status(500).json({ message: "Something went wrong" });
  }
}

async function editProfile(req, res) {
  try {
    const { displayName, bio } = req.body;

    const user = await User.findByIdAndUpdate(
      req.user.id,
      { displayName, bio },
      { returnDocument: "after", runValidators: true }
    );

    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    res.json({ user: displayProfile(user) });
  } catch (err) {
    if (err.name === "ValidationError") {
      const firstError = Object.values(err.errors)[0];
      return res.status(400).json({ message: firstError.message });
    }

    console.error("wont be able to edit profile", err);
    res.status(500).json({ message: "Something went wrong" });
  }
}

async function uploadAvatar(req, res) {
  try {
    if (!req.file) {
      return res.status(400).json({ message: "Please choose a PNG, JPG or WEBP image" });
    }

    // Turn the photo into text so it fits in the avatarUrl field
    const photo = req.file.buffer.toString("base64");
    const avatarUrl = `data:${req.file.mimetype};base64,${photo}`;

    const user = await User.findByIdAndUpdate(
      req.user.id,
      { avatarUrl },
      { returnDocument: "after" }
    );

    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    res.json({ user: displayProfile(user) });
  } catch (err) {
    console.error("wont be able to upload avatar", err);
    res.status(500).json({ message: "Something went wrong" });
  }
}

async function removeAvatar(req, res) {
  try {
    const user = await User.findByIdAndUpdate(
      req.user.id,
      { avatarUrl: "" },
      { returnDocument: "after" }
    );

    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    res.json({ user: displayProfile(user) });
  } catch (err) {
    console.error("wont be able to remove avatar", err);
    res.status(500).json({ message: "Something went wrong" });
  }
}

// The newest 50 comments of a user, for the Comments tab
async function viewComments(req, res) {
  try {
    const user = await User.findOne({ username: req.params.username });

    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    // Each comment only stores the id of its post, so populate gets the post's
    // title and its community's name. If "match" fails, we get null instead.
    const comments = await Comment.find({ author: user._id, isDeleted: false, isRemoved: false })
      .sort({ createdAt: -1 })
      .limit(50)
      .populate({
        path: "post",
        match: { isDeleted: false, isRemoved: false },
        select: "title community",
        populate: { path: "community", match: { isPrivate: { $ne: true } }, select: "name" },
      });

    // Skip comments on deleted posts and in private communities
    const visible = comments.filter((comment) => comment.post && comment.post.community);

    res.json({ comments: visible });
  } catch (err) {
    console.error("wont be able to view comments", err);
    res.status(500).json({ message: "Something went wrong" });
  }
}

module.exports = { viewProfile, viewComments, editProfile, uploadAvatar, removeAvatar };
