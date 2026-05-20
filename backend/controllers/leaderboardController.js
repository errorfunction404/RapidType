const TypingResult = require('../models/TypingResult');

exports.getLeaderboard = async (req, res) => {
  try {
    const { period, limit } = req.query;
    const maxResults = parseInt(limit) || 50;

    let dateFilter = {};
    const now = new Date();

    if (period === 'daily') {
      dateFilter = { $gte: new Date(now.getFullYear(), now.getMonth(), now.getDate()) };
    } else if (period === 'weekly') {
      const dayOfWeek = now.getDay();
      dateFilter = { $gte: new Date(now.getFullYear(), now.getMonth(), now.getDate() - dayOfWeek) };
    } else if (period === 'monthly') {
      dateFilter = { $gte: new Date(now.getFullYear(), now.getMonth(), 1) };
    }

    const matchStage = { guest: false };
    if (Object.keys(dateFilter).length > 0) {
      matchStage.createdAt = dateFilter;
    }

    const leaderboard = await TypingResult.aggregate([
      { $match: matchStage },
      {
        $group: {
          _id: '$user',
          bestWpm: { $max: '$wpm' },
          avgWpm: { $avg: '$wpm' },
          avgAccuracy: { $avg: '$accuracy' },
          totalTests: { $sum: 1 },
          bestAccuracy: { $max: '$accuracy' }
        }
      },
      { $sort: { bestWpm: -1 } },
      { $limit: maxResults },
      {
        $lookup: {
          from: 'users',
          localField: '_id',
          foreignField: '_id',
          as: 'user'
        }
      },
      { $unwind: '$user' },
      {
        $project: {
          _id: 1,
          username: '$user.username',
          avatar: '$user.avatar',
          level: '$user.level',
          xp: '$user.xp',
          bestWpm: 1,
          avgWpm: { $round: ['$avgWpm', 0] },
          avgAccuracy: { $round: ['$avgAccuracy', 1] },
          totalTests: 1,
          bestAccuracy: 1
        }
      }
    ]);

    res.json({ leaderboard });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
