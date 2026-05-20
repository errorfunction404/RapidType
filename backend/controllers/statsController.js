const TypingResult = require('../models/TypingResult');

const getDateRange = (period) => {
  const now = new Date();
  let start;

  switch (period) {
    case 'daily':
      start = new Date(now.getFullYear(), now.getMonth(), now.getDate());
      break;
    case 'weekly':
      const dayOfWeek = now.getDay();
      start = new Date(now.getFullYear(), now.getMonth(), now.getDate() - dayOfWeek);
      break;
    case 'monthly':
      start = new Date(now.getFullYear(), now.getMonth(), 1);
      break;
    default:
      start = new Date(0);
  }

  return { start, end: now };
};

exports.getStats = async (req, res) => {
  try {
    const { userId } = req.params;
    const { period } = req.query;

    let matchCondition = { user: userId };
    if (period && period !== 'all') {
      const { start, end } = getDateRange(period);
      matchCondition.createdAt = { $gte: start, $lte: end };
    }

    const stats = await TypingResult.aggregate([
      { $match: matchCondition },
      {
        $group: {
          _id: null,
          totalTests: { $sum: 1 },
          avgWpm: { $avg: '$wpm' },
          maxWpm: { $max: '$wpm' },
          avgAccuracy: { $avg: '$accuracy' },
          totalTime: { $sum: '$timeMode' },
          totalChars: { $sum: '$totalChars' },
          bestAccuracy: { $max: '$accuracy' }
        }
      }
    ]);

    const history = await TypingResult.find(matchCondition)
      .sort({ createdAt: -1 })
      .limit(50)
      .select('wpm accuracy createdAt timeMode mode consistency');

    res.json({
      stats: stats.length > 0 ? stats[0] : {
        totalTests: 0, avgWpm: 0, maxWpm: 0, avgAccuracy: 0,
        totalTime: 0, totalChars: 0, bestAccuracy: 0
      },
      history
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.getDistribution = async (req, res) => {
  try {
    const { userId } = req.params;

    const wpmDistribution = await TypingResult.aggregate([
      { $match: { user: userId } },
      {
        $bucket: {
          groupId: '$wpm',
          boundaries: [0, 20, 40, 60, 80, 100, 120, 140, 160, 200],
          default: '200+',
          output: { count: { $sum: 1 } }
        }
      }
    ]);

    const dailyActivity = await TypingResult.aggregate([
      { $match: { user: userId, createdAt: { $gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000) } } },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
          count: { $sum: 1 },
          avgWpm: { $avg: '$wpm' }
        }
      },
      { $sort: { _id: 1 } }
    ]);

    res.json({ wpmDistribution, dailyActivity });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
