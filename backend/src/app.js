import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import env from './config/env.js';
import requestLogger from './middleware/requestLogger.js';
import notFoundMiddleware from './middleware/notFoundMiddleware.js';
import errorMiddleware from './middleware/errorMiddleware.js';

import healthRoutes from './routes/healthRoutes.js';
import assetRoutes from './routes/assetRoutes.js';
import sentimentRoutes from './routes/sentimentRoutes.js';
import predictionRoutes from './routes/predictionRoutes.js';
import newsRoutes from './routes/newsRoutes.js';
import ingestionRoutes from './routes/ingestionRoutes.js';
import evaluationRoutes from './routes/evaluationRoutes.js';
import dashboardRoutes from './routes/dashboardRoutes.js';

const app = express();

app.set('trust proxy', 1);
app.use(helmet());
app.use(
  cors({
    origin: env.corsOrigins,
    credentials: true,
  })
);
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true }));

if (env.nodeEnv !== 'test') {
  app.use(requestLogger);
}

const apiLimiter = rateLimit({
  windowMs: env.rateLimitWindowMs,
  max: env.rateLimitMax,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    status: 'error',
    message: 'Too many requests, please try again later.',
    code: 'RATE_LIMIT_EXCEEDED',
  },
});

app.use('/api', apiLimiter);

app.get('/', (req, res) => {
  res.json({
    status: 'success',
    message: 'HengSeng Sentiment Price Prediction Agent API',
    docs: '/api/health',
  });
});

app.use('/api/health', healthRoutes);
app.use('/api/assets', assetRoutes);
app.use('/api/sentiment', sentimentRoutes);
app.use('/api/predictions', predictionRoutes);
app.use('/api/news', newsRoutes);
app.use('/api/ingestion', ingestionRoutes);
app.use('/api/evaluation', evaluationRoutes);
app.use('/api/dashboard', dashboardRoutes);

app.use(notFoundMiddleware);
app.use(errorMiddleware);

export default app;
