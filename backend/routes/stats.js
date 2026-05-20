const express = require('express');
const router = express.Router();
const { getStats, getDistribution } = require('../controllers/statsController');
const { auth } = require('../middleware/auth');

router.get('/:userId', auth, getStats);
router.get('/distribution/:userId', auth, getDistribution);

module.exports = router;
