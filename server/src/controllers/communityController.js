const mongoose = require('mongoose');
const Community = require('../models/Community');
const Post = require('../models/Post');

function toBoolean(value) {
  if (typeof value === 'string') return value.toLowerCase() === 'true';
  return Boolean(value);
}

function communityResponse(community, userId, includeModerators = false) {
  const data = community.toObject();
  const isMember = community.members.some((member) => String(member) === String(userId));
  const isCreator = String(community.creator) === String(userId);
  const isModerator = isCreator
    || (community.moderators || []).some((member) => String(member) === String(userId));

  delete data.members;
  if (!includeModerators && !isCreator) delete data.moderators;

  return { ...data, isMember, isModerator, isCreator };
}

const createCommunity = async (req, res) => {
  const { name, description, isPrivate = false } = req.body;

  if (!name || !name.trim()) {
    return res.status(400).json({ message: 'Community name is required.' });
  }
  const communityName = name.trim().toLowerCase();
  const existingCommunity = await Community.findOne({ name: communityName });

  if (existingCommunity) {
    return res.status(400).json({ message: 'That community name is already taken.' });
  }

  const community = await Community.create({
    name: communityName,
    description,
    isPrivate: toBoolean(isPrivate),
    creator: req.user.id,
    members: [req.user.id],
    moderators: [req.user.id],
    memberCount: 1,
  });

  res.status(201).json(communityResponse(community, req.user.id, true));
};
const getCommunities = async (req, res) => {
  const userId = req.user ? req.user.id : null; // null = guest
  const filter = userId ? { $or: [{ isPrivate: { $ne: true } }, { members: userId }] } : { isPrivate: { $ne: true } };
  const communities = await Community.find(filter).sort({ createdAt: -1 });
  res.json(communities.map((community) => communityResponse(community, userId)));
};
const getCommunityByName = async (req, res) => {
  const communityName = req.params.name.trim().toLowerCase();
  const community = await Community.findOne({ name: communityName });

  if (!community) {
    return res.status(404).json({ message: 'Community not found.' });
  }

  const userId = req.user ? req.user.id : null; // null = guest
  if (community.isPrivate && !community.members.some((member) => String(member) === String(userId))) {
    return res.status(403).json({ message: 'You must join this private community to view it.' });
  }

  res.json(communityResponse(community, userId));
};

const joinCommunity = async (req, res) => {
  const community = await Community.findOneAndUpdate(
    { name: req.params.name.trim().toLowerCase(), members: { $ne: req.user.id } },
    { $addToSet: { members: req.user.id }, $inc: { memberCount: 1 } },
    { new: true }
  );

  if (!community) {
    const existing = await Community.findOne({ name: req.params.name.trim().toLowerCase() });
    if (!existing) return res.status(404).json({ message: 'Community not found.' });
    const alreadyMember = existing.members.some((member) => String(member) === String(req.user.id));
    if (existing.isPrivate && !alreadyMember) {
      return res.status(403).json({ message: 'Private communities require approval to join.' });
    }
    return res.status(200).json(communityResponse(existing, req.user.id));
  }
  res.json(communityResponse(community, req.user.id));
};

const leaveCommunity = async (req, res) => {
  const community = await Community.findOneAndUpdate(
    { name: req.params.name.trim().toLowerCase(), members: req.user.id, creator: { $ne: req.user.id } },
    { $pull: { members: req.user.id }, $inc: { memberCount: -1 } },
    { new: true }
  );

  if (!community) {
    const existing = await Community.findOne({ name: req.params.name.trim().toLowerCase() });
    if (!existing) return res.status(404).json({ message: 'Community not found.' });
    if (String(existing.creator) === String(req.user.id)) {
      return res.status(400).json({ message: 'The community creator cannot leave.' });
    }
    return res.status(200).json(communityResponse(existing, req.user.id));
  }
  res.json(communityResponse(community, req.user.id));
};

const addModerator = async (req, res) => {
  if (!req.body.userId) {
    return res.status(400).json({ message: 'User ID is required.' });
  }
  if (!mongoose.isValidObjectId(req.body.userId)) {
    return res.status(400).json({ message: 'User ID must be a valid MongoDB ID.' });
  }

  const existing = await Community.findOne({ name: req.params.name.trim().toLowerCase() });
  if (!existing) return res.status(404).json({ message: 'Community not found.' });
  if (String(existing.creator) !== String(req.user.id)) {
    return res.status(403).json({ message: 'Only the community creator can manage moderators.' });
  }
  if (!existing.members.some((member) => String(member) === String(req.body.userId))) {
    return res.status(400).json({ message: 'User must join the community before becoming a moderator.' });
  }

  const community = await Community.findOneAndUpdate(
    { _id: existing._id },
    { $addToSet: { moderators: req.body.userId } },
    { new: true }
  );
  res.json(communityResponse(community, req.user.id, true));
};

const removeModerator = async (req, res) => {
  const community = await Community.findOneAndUpdate(
    { name: req.params.name.trim().toLowerCase(), creator: req.user.id, moderators: req.params.userId },
    { $pull: { moderators: req.params.userId } },
    { new: true }
  );

  if (!community) {
    const existing = await Community.findOne({ name: req.params.name.trim().toLowerCase() });
    if (!existing) return res.status(404).json({ message: 'Community not found.' });
    return res.status(403).json({ message: 'Only the community creator can manage moderators.' });
  }

  res.json(communityResponse(community, req.user.id, true));
};

const updateCommunity = async (req, res) => {
  const updates = {};

  if (req.body.name !== undefined) {
    const name = String(req.body.name).trim().toLowerCase();
    if (!name) return res.status(400).json({ message: 'Community name is required.' });
    updates.name = name;
  }
  if (req.body.description !== undefined) updates.description = req.body.description;
  if (req.body.isPrivate !== undefined) updates.isPrivate = toBoolean(req.body.isPrivate);

  if (Object.keys(updates).length === 0) {
    return res.status(400).json({ message: 'At least one community field is required.' });
  }

  if (updates.name && updates.name !== req.params.name.trim().toLowerCase()) {
    const existingCommunity = await Community.findOne({ name: updates.name });
    if (existingCommunity) {
      return res.status(400).json({ message: 'That community name is already taken.' });
    }
  }

  const community = await Community.findOneAndUpdate(
    { name: req.params.name.trim().toLowerCase() },
    { $set: updates },
    { new: true, runValidators: true }
  );

  if (!community) return res.status(404).json({ message: 'Community not found.' });
  res.json(communityResponse(community, req.user.id));
};

const deleteCommunity = async (req, res) => {
  const community = await Community.findOneAndDelete({
    name: req.params.name.trim().toLowerCase(),
  });

  if (!community) return res.status(404).json({ message: 'Community not found.' });

  // Its posts have no community any more, so hide them from every feed
  await Post.updateMany({ community: community._id }, { isRemoved: true });
  res.status(204).send();
};

module.exports = {
  createCommunity,
  getCommunities,
  getCommunityByName,
  joinCommunity,
  leaveCommunity,
  addModerator,
  removeModerator,
  updateCommunity,
  deleteCommunity,
};
