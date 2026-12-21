const mongoose = require('mongoose');
const Community = require('../models/Community');
const Post = require('../models/Post');
const User = require('../models/User');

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
  const hasPendingJoinRequest = Boolean(userId)
    && (community.joinRequests || []).some((request) => String(request.user) === String(userId) && request.status === 'pending');

  delete data.members;
  if (!includeModerators && !isCreator) delete data.moderators;
  delete data.joinRequests;

  return {
    ...data,
    isMember,
    isModerator,
    isCreator,
    hasPendingJoinRequest,
    canViewContent: !community.isPrivate || isMember,
  };
}

// Replaces the moderator ids with { _id, username }, so the page can show names
async function withModeratorNames(response) {
  if (!response.moderators) return response;
  const users = await User.find({ _id: { $in: response.moderators } }).select('username');
  const names = {};
  users.forEach((user) => { names[user._id] = user.username; });
  return { ...response, moderators: response.moderators.map((id) => ({ _id: id, username: names[id] || 'unknown' })) };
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
// Every community is listed, private ones too (like Reddit): anyone can find a private
// community and ask to join. Only its posts are hidden from non-members.
const getCommunities = async (req, res) => {
  const userId = req.user ? req.user.id : null; // null = guest
  const communities = await Community.find({}).sort({ createdAt: -1 });
  res.json(communities.map((community) => communityResponse(community, userId)));
};
const getCommunityByName = async (req, res) => {
  const communityName = req.params.name.trim().toLowerCase();
  const community = await Community.findOne({ name: communityName });

  if (!community) {
    return res.status(404).json({ message: 'Community not found.' });
  }
  const userId = req.user ? req.user.id : null;
  res.json(await withModeratorNames(communityResponse(community, userId)));
};
const joinCommunity = async (req, res) => {
  // Only public communities can be joined directly. A private one needs an approved join request.
  const community = await Community.findOneAndUpdate(
    { name: req.params.name.trim().toLowerCase(), members: { $ne: req.user.id }, isPrivate: { $ne: true } },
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

const requestToJoin = async (req, res) => {
  const name = req.params.name.trim().toLowerCase();
  const community = await Community.findOne({ name });
  if (!community) return res.status(404).json({ message: 'Community not found.' });
  if (!community.isPrivate) return res.status(400).json({ message: 'Public communities can be joined directly.' });
  if (community.members.some((member) => String(member) === String(req.user.id))) {
    return res.status(400).json({ message: 'You are already a member.' });
  }

  const pending = community.joinRequests.some((request) => String(request.user) === String(req.user.id) && request.status === 'pending');
  if (pending) return res.json({ message: 'Join request is already pending.', status: 'pending' });

  await Community.updateOne(
    { _id: community._id },
    { $push: { joinRequests: { user: req.user.id, status: 'pending' } } }
  );
  res.status(201).json({ message: 'Join request sent.', status: 'pending' });
};

const getJoinRequests = async (req, res) => {
  const requests = await Community.findById(req.community._id)
    .select('joinRequests')
    .populate('joinRequests.user', 'username');
  res.json((requests?.joinRequests || []).filter((request) => request.status === 'pending'));
};

const reviewJoinRequest = async (req, res) => {
  const { status } = req.body || {};
  if (!['approved', 'rejected'].includes(status)) {
    return res.status(400).json({ message: 'Status must be approved or rejected.' });
  }

  const userId = req.params.userId;
  const community = await Community.findOne({
    _id: req.community._id,
    joinRequests: { $elemMatch: { user: userId, status: 'pending' } },
  });
  if (!community) return res.status(404).json({ message: 'Pending join request not found.' });

  const requestUpdate = { $set: { 'joinRequests.$.status': status, 'joinRequests.$.reviewedAt': new Date() } };
  if (status === 'approved' && !community.members.some((member) => String(member) === String(userId))) {
    requestUpdate.$addToSet = { members: userId };
    requestUpdate.$inc = { memberCount: 1 };
  }
  const updated = await Community.findOneAndUpdate(
    { _id: community._id, joinRequests: { $elemMatch: { user: userId, status: 'pending' } } },
    requestUpdate,
    { new: true }
  );
  if (!updated) return res.status(409).json({ message: 'Join request was already reviewed.' });
  res.json({ message: `Join request ${status}.`, status });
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
  let userId = String(req.body.userId || '').trim();
  if (!userId) {
    return res.status(400).json({ message: 'Username is required.' });
  }
  // A username is easier to type than an id, so accept both
  if (!mongoose.isValidObjectId(userId)) {
    const user = await User.findOne({ username: userId });
    if (!user) return res.status(404).json({ message: `There is no user called u/${userId}.` });
    userId = String(user._id);
  }

  const existing = await Community.findOne({ name: req.params.name.trim().toLowerCase() });
  if (!existing) return res.status(404).json({ message: 'Community not found.' });
  if (String(existing.creator) !== String(req.user.id)) {
    return res.status(403).json({ message: 'Only the community creator can manage moderators.' });
  }
  if (!existing.members.some((member) => String(member) === userId)) {
    return res.status(400).json({ message: 'User must join the community before becoming a moderator.' });
  }
  if ((existing.moderators || []).some((moderator) => String(moderator) === userId)) {
    return res.status(400).json({ message: 'That user is already a moderator.' });
  }

  const community = await Community.findOneAndUpdate(
    { _id: existing._id },
    { $addToSet: { moderators: userId } },
    { new: true }
  );
  res.json(await withModeratorNames(communityResponse(community, req.user.id, true)));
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

  res.json(await withModeratorNames(communityResponse(community, req.user.id, true)));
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
  await Post.updateMany({ community: community._id }, { isRemoved: true });
  res.status(204).send();
};

module.exports = {
  createCommunity,
  getCommunities,
  getCommunityByName,
  joinCommunity,
  leaveCommunity,
  requestToJoin,
  getJoinRequests,
  reviewJoinRequest,
  addModerator,
  removeModerator,
  updateCommunity,
  deleteCommunity,
};
