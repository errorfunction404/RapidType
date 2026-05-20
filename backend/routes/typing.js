const express = require('express');
const router = express.Router();
const { getRandomWords, getQuotes } = require('../controllers/typingController');

router.get('/randomWords', getRandomWords);
router.get('/quotes', getQuotes);

module.exports = router;
