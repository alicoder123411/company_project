import AssetModel from '../models/Asset.js';
import SentimentModel from '../models/Sentiment.js';
import PredictionModel from '../models/Prediction.js';
import SocialPostModel from '../models/SocialPost.js';
import NewsModel from '../models/News.js';
import { isDatabaseConfigured } from '../config/database.js';

export const assetService = {
  async listAssets({ search = '', exchange = '' } = {}) {
    if (!isDatabaseConfigured()) {
      return {
        items: [],
        source: 'unconfigured',
        message: 'PostgreSQL is not configured. Set DATABASE_URL to load tracked assets.',
      };
    }

    const items = await AssetModel.findAll({ search, exchange });
    return {
      items,
      source: 'database',
    };
  },

  async getAssetDetails(ticker) {
    if (!isDatabaseConfigured()) {
      return null;
    }

    const asset = await AssetModel.findByTicker(ticker);
    if (!asset) {
      return null;
    }

    const [latestSentiment, sentimentHistory, predictions, engagement, recentNews] = await Promise.all([
      SentimentModel.findLatestByTicker(ticker),
      SentimentModel.findHistoryByTicker(ticker, { limit: 30 }),
      PredictionModel.findByTicker(ticker, { limit: 15 }),
      SocialPostModel.getEngagementStats(ticker),
      NewsModel.findByTicker(ticker, { limit: 10 }),
    ]);

    return {
      asset,
      latestSentiment,
      sentimentHistory,
      predictions,
      latestPrediction: predictions[0] || null,
      engagement,
      recentNews,
    };
  },
};

export default assetService;
