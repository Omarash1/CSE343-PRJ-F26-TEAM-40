const Community = require('../models/Community');

const createCommunity = async (req, res) => {
  try {
    const { name, description } = req.body;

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
      creator: req.user.id,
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
    const communities = await Community.find().sort({ createdAt: -1 });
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

    res.json(community);
  } catch (error) {
    res.status(500).json({ message: 'Could not get community.' });
  }
};

module.exports = {
  createCommunity,
  getCommunities,
  getCommunityByName,
};
