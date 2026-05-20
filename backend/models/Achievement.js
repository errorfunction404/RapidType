const mongoose = require('mongoose');

const achievementSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true
  },
  description: {
    type: String,
    required: true
  },
  icon: {
    type: String,
    required: true
  },
  xpReward: {
    type: Number,
    default: 50
  },
  condition: {
    type: String,
    required: true
  },
  threshold: {
    type: Number,
    required: true
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
});

const Achievement = mongoose.model('Achievement', achievementSchema);

const seedAchievements = async () => {
  const count = await Achievement.countDocuments();
  if (count > 0) return;

  await Achievement.insertMany([
    { name: 'First Steps', description: 'Complete your first typing test', icon: '🎯', condition: 'totalTests', threshold: 1, xpReward: 25 },
    { name: 'Getting Started', description: 'Complete 10 typing tests', icon: '🚀', condition: 'totalTests', threshold: 10, xpReward: 50 },
    { name: 'Dedicated', description: 'Complete 50 typing tests', icon: '🔥', condition: 'totalTests', threshold: 50, xpReward: 150 },
    { name: 'Typing Master', description: 'Complete 100 typing tests', icon: '👑', condition: 'totalTests', threshold: 100, xpReward: 300 },
    { name: 'Speed Demon', description: 'Reach 50 WPM', icon: '⚡', condition: 'wpm', threshold: 50, xpReward: 100 },
    { name: 'Fast Fingers', description: 'Reach 80 WPM', icon: '💨', condition: 'wpm', threshold: 80, xpReward: 200 },
    { name: 'Lightning Strikes', description: 'Reach 120 WPM', icon: '🌩️', condition: 'wpm', threshold: 120, xpReward: 500 },
    { name: 'Perfect Accuracy', description: 'Complete a test with 100% accuracy', icon: '💎', condition: 'accuracy', threshold: 100, xpReward: 250 },
    { name: 'Nearly Perfect', description: 'Complete 10 tests with 98%+ accuracy', icon: '🎯', condition: 'accuracyCount', threshold: 10, xpReward: 200 },
    { name: 'Marathon', description: 'Complete a 120-second test', icon: '🏃', condition: 'timeMode', threshold: 120, xpReward: 100 },
    { name: 'Consistent', description: 'Get 90%+ consistency in a test', icon: '📊', condition: 'consistency', threshold: 90, xpReward: 75 },
    { name: 'Rising Star', description: 'Reach level 5', icon: '⭐', condition: 'level', threshold: 5, xpReward: 150 },
    { name: 'Veteran', description: 'Reach level 10', icon: '🏅', condition: 'level', threshold: 10, xpReward: 400 },
    { name: 'Legend', description: 'Reach level 25', icon: '🏆', condition: 'level', threshold: 25, xpReward: 1000 }
  ]);
};

module.exports = { Achievement, seedAchievements };
