const Community = require('../models/Community');

const createCommunity = async (req, res) => {
  try {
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
      isPrivate: Boolean(isPrivate),
      creator: req.user.id,
      members: [req.user.id],
      memberCount: 1,
    });

    res.status(201).json(community);
  } catch (error) {
    if (error.code === 11000) {
      return res.status(400).json({ message: 'That community name is already taken.' });
    }

    res.status(500).json({ message: 'Could not create community.' });
  }
};
const getCommunities = async (req, res) => {
  try {
    const communities = await Community.find({
      $or: [{ isPrivate: false }, { members: req.user?.id }],
    }).sort({ createdAt: -1 });
    res.json(communities);
  } catch (error) {
    res.status(500).json({ message: 'Could not get communities.' });
  }
};
const getCommunityByName = async (req, res) => {
  try {
    const communityName = req.params.name.trim().toLowerCase();
    const community = await Community.findOne({ name: communityName });

    if (!community) {
      return res.status(404).json({ message: 'Community not found.' });
    }

    if (community.isPrivate && !community.members.some((member) => String(member) === String(req.user?.id))) {
      return res.status(403).json({ message: 'You must join this private community to view it.' });
    }

    res.json({
      ...community.toObject(),
      isMember: community.members.some((member) => String(member) === String(req.user?.id)),
    });
  } catch (error) {
    res.status(500).json({ message: 'Could not get community.' });
  }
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
    return res.status(200).json({ ...existing.toObject(), isMember: true });
  }
  res.json({ ...community.toObject(), isMember: true });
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
    return res.status(200).json({ ...existing.toObject(), isMember: false });
  }
  res.json({ ...community.toObject(), isMember: false });
};

module.exports = {
  createCommunity,
  getCommunities,
  getCommunityByName,
  joinCommunity,
  leaveCommunity,
};
