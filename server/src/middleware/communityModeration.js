const Community = require('../models/Community');

async function requireCommunityModerator(req, res, next) {
  try {
    const name = req.params.name || req.params.communityName;
    if (!name) {
      return res.status(400).json({ message: 'Community name is required.' });
    }

    const community = await Community.findOne({ name: name.trim().toLowerCase() });
    if (!community) {
      return res.status(404).json({ message: 'Community not found.' });
    }

    const isModerator = String(community.creator) === String(req.user.id)
      || community.moderators.some((moderator) => String(moderator) === String(req.user.id));

    if (!isModerator) {
      return res.status(403).json({ message: 'Moderator permission required.' });
    }

    req.community = community;
    next();
  } catch (error) {
    res.status(500).json({ message: 'Could not verify moderator permissions.' });
  }
}

module.exports = { requireCommunityModerator };
