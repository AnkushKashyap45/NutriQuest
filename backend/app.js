const express = require('express');
const cors = require('cors');
const env = require('./config/env');
const { testConnection } = require('./config/db');
const { apiLimiter } = require('./middleware/rateLimitMiddleware');
const { notFoundHandler, errorHandler } = require('./middleware/errorMiddleware');
const AppError = require('./utils/AppError');
const asyncHandler = require('./utils/asyncHandler');
const { sendSuccess } = require('./utils/response');

const authRoutes = require('./routes/authRoutes');
const userRoutes = require('./routes/userRoutes');
const foodRoutes = require('./routes/foodRoutes');
const activityRoutes = require('./routes/activityRoutes');
const quizRoutes = require('./routes/quizRoutes');
const progressRoutes = require('./routes/progressRoutes');
const adminRoutes = require('./routes/adminRoutes');

const app = express();

app.use(
  cors({
    origin(origin, callback) {
      if (!origin || env.corsOrigins.includes(origin)) {
        return callback(null, true);
      }
      return callback(new AppError(`Origin ${origin} not allowed by CORS`, 403));
    },
    credentials: true,
  }),
);

app.use(express.json({ limit: '100kb' }));
app.use('/api', apiLimiter);

app.get(
  '/api/health',
  asyncHandler(async (_req, res) => {
    const database = await testConnection();
    return sendSuccess(res, 200, 'NutriQuest API server is running.', {
      status: 'ok',
      environment: env.nodeEnv,
      database,
    });
  }),
);

app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api', foodRoutes);
app.use('/api/activities', activityRoutes);
app.use('/api/quizzes', quizRoutes);
app.use('/api/progress', progressRoutes);
app.use('/api/admin', adminRoutes);

app.use(notFoundHandler);
app.use(errorHandler);

module.exports = app;
