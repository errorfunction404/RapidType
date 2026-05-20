const mongoose = require('mongoose');

const typingResultSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    default: null
  },
  wpm: {
    type: Number,
    required: true
  },
  accuracy: {
    type: Number,
    required: true
  },
  rawWpm: {
    type: Number,
    required: true
  },
  correctChars: {
    type: Number,
    required: true
  },
  incorrectChars: {
    type: Number,
    required: true
  },
  totalChars: {
    type: Number,
    required: true
  },
  timeMode: {
    type: Number,
    required: true
  },
  mode: {
    type: String,
    enum: ['words', 'quotes', 'custom'],
    required: true
  },
  consistency: {
    type: Number,
    default: 0
  },
  guest: {
    type: Boolean,
    default: false
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
});

typingResultSchema.index({ user: 1, createdAt: -1 });
typingResultSchema.index({ wpm: -1 });

module.exports = mongoose.model('TypingResult', typingResultSchema);
