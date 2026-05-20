const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const rateLimit = require('express-rate-limit');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });

const connectDB = require('./config/db');
const { seedAchievements } = require('./models/Achievement');

const authRoutes = require('./routes/auth');
const typingRoutes = require('./routes/typing');
const resultRoutes = require('./routes/results');
const statsRoutes = require('./routes/stats');
const leaderboardRoutes = require('./routes/leaderboard');

const app = express();

const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 100,
  message: { message: 'Too many requests, please try again later.' }
});

app.use(helmet({ contentSecurityPolicy: false }));
app.use(cors({ origin: '*', credentials: true }));
app.use(morgan('dev'));
app.use(express.json({ limit: '10mb' }));
app.use('/api', limiter);

app.use('/api/auth', authRoutes);
app.use('/api/typing', typingRoutes);
app.use('/api/results', resultRoutes);
app.use('/api/stats', statsRoutes);
app.use('/api/leaderboard', leaderboardRoutes);

app.use((req, res, next) => {
  const isDBRoute = req.path.startsWith('/api/auth') ||
    req.path.startsWith('/api/results') ||
    req.path.startsWith('/api/stats') ||
    req.path.startsWith('/api/leaderboard');
  if (isDBRoute && !require('mongoose').connection.readyState) {
    return res.status(503).json({ message: 'Database unavailable. Start MongoDB to use this feature.' });
  }
  next();
});

app.use(express.static(path.join(__dirname, '..', 'frontend')));

app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, '..', 'frontend', 'index.html'));
});

const PORT = process.env.PORT || 5000;

const start = async () => {
  try {
    await connectDB();
    await seedAchievements();
    console.log('Database connected and seeded');
  } catch (err) {
    console.warn('MongoDB unavailable — running without database features');
    console.warn('Typing tests will still work. Login, stats, and leaderboard require MongoDB.');
  }

  app.listen(PORT, () => {
    console.log(`RapidType server running on port ${PORT}`);
  });
};

start();
