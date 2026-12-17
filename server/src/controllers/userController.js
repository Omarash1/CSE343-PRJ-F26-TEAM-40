const User = require("../models/User");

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

module.exports = { viewProfile, editProfile };
