const TypingResult = require('../models/TypingResult');
const User = require('../models/User');
const { Achievement } = require('../models/Achievement');

exports.saveResult = async (req, res) => {
  try {
    const { wpm, accuracy, rawWpm, correctChars, incorrectChars, totalChars, timeMode, mode, consistency } = req.body;

    const result = await TypingResult.create({
      user: req.user ? req.user._id : null,
      wpm,
      accuracy,
      rawWpm,
      correctChars,
      incorrectChars,
      totalChars,
      timeMode,
      mode,
      consistency,
      guest: !req.user
    });

    if (req.user) {
      await User.findByIdAndUpdate(req.user._id, {
        $inc: { totalTests: 1, totalTime: timeMode, xp: Math.round(wpm * 2 + accuracy) }
      });

      const user = await User.findById(req.user._id);
      const newLevel = Math.floor(Math.sqrt(user.xp / 100)) + 1;
      if (newLevel > user.level) {
        user.level = newLevel;
        await user.save();
      }

      const allAchievements = await Achievement.find();
      const userAchievements = user.achievements || [];
      const newAchievements = [];

      for (const achievement of allAchievements) {
        if (userAchievements.includes(achievement._id)) continue;

        let earned = false;
        switch (achievement.condition) {
          case 'totalTests':
            earned = user.totalTests >= achievement.threshold;
            break;
          case 'wpm':
            earned = wpm >= achievement.threshold;
            break;
          case 'accuracy':
            earned = accuracy >= achievement.threshold;
            break;
          case 'accuracyCount': {
            const count = await TypingResult.countDocuments({
              user: req.user._id,
              accuracy: { $gte: 98 }
            });
            earned = count >= achievement.threshold;
            break;
          }
          case 'timeMode':
            earned = timeMode >= achievement.threshold;
            break;
          case 'consistency':
            earned = (consistency || 0) >= achievement.threshold;
            break;
          case 'level':
            earned = user.level >= achievement.threshold;
            break;
        }

        if (earned) {
          newAchievements.push(achievement._id);
          user.xp += achievement.xpReward;
        }
      }

      if (newAchievements.length > 0) {
        user.achievements.push(...newAchievements);
        user.level = Math.floor(Math.sqrt(user.xp / 100)) + 1;
        await user.save();

        const earnedAchievements = await Achievement.find({ _id: { $in: newAchievements } });
        return res.status(201).json({ result, newAchievements: earnedAchievements, xpGained: Math.round(wpm * 2 + accuracy) });
      }

      return res.status(201).json({ result, newAchievements: [], xpGained: Math.round(wpm * 2 + accuracy) });
    }

    res.status(201).json({ result, newAchievements: [], xpGained: 0 });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.getResults = async (req, res) => {
  try {
    const { userId } = req.params;
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 20;

    const results = await TypingResult.find({ user: userId })
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit);

    const total = await TypingResult.countDocuments({ user: userId });

    res.json({
      results,
      total,
      page,
      pages: Math.ceil(total / limit)
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
