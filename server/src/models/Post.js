const mongoose = require("mongoose");

const postSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 300 },
    type: { type: String, enum: ["text", "image", "link"], default: "text" },
    body: { type: String, default: "", maxlength: 40000 }, // text posts
    imageUrl: { type: String },                             // image posts
    linkUrl: { type: String },                              // link posts

    author: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    community: { type: mongoose.Schema.Types.ObjectId, ref: "Community", required: true },

    score: { type: Number, default: 0 },        // changed by Member 3's votes ($inc)
    commentCount: { type: Number, default: 0 }, // changed by Member 3's comments ($inc)
    hotScore: { type: Number, default: 0 },     // for "Hot" sorting, see utils/hot.js

    isDeleted: { type: Boolean, default: false }, // author deleted it -> shows "[deleted]"
    isRemoved: { type: Boolean, default: false }, // moderator removed it (Member 4)
    editedAt: { type: Date },
  },
  { timestamps: true } // adds createdAt and updatedAt automatically
);

// Indexes: one per way we sort, so MongoDB reads posts already in order
// instead of sorting every post in memory. _id breaks ties.
postSchema.index({ createdAt: -1, _id: -1 });
postSchema.index({ score: -1, _id: -1 });
postSchema.index({ hotScore: -1, _id: -1 });
postSchema.index({ community: 1, createdAt: -1, _id: -1 });
postSchema.index({ community: 1, score: -1, _id: -1 });
postSchema.index({ community: 1, hotScore: -1, _id: -1 });

module.exports = mongoose.model("Post", postSchema);