const express = require('express');
const { requireAuth } = require('../middleware/auth');
const {
  createCommunity,
  getCommunities,
  getCommunityByName,
  joinCommunity,
  leaveCommunity,
} = require('../controllers/communityController');

const router = express.Router();

router.use(requireAuth);
router.get('/', getCommunities);
router.post('/', createCommunity);
router.get('/:name', getCommunityByName);
router.post('/:name/join', joinCommunity);
router.delete('/:name/join', leaveCommunity);

module.exports = router;
