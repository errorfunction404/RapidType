const express = require('express');
const router = express.Router();
const { saveResult, getResults } = require('../controllers/resultController');
const { auth, optionalAuth } = require('../middleware/auth');

router.post('/save', optionalAuth, saveResult);
router.get('/:userId', auth, getResults);

module.exports = router;
