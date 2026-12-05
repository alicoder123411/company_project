import SentimentModel from '../models/Sentiment.js';
import NewsModel from '../models/News.js';
import SocialPostModel from '../models/SocialPost.js';
import { isDatabaseConfigured } from '../config/database.js';

export const sentimentService = {
  async getAllSentiment() {
    if (!isDatabaseConfigured()) {
      return {
        records: [],
        summary: {
          positiveCount: 0,
          negativeCount: 0,
          neutralCount: 0,
          totalMentions: 0,
          averageScore: null,
        },
        databaseConfigured: false,
      };
    }

    const records = await SentimentModel.findLatestAll();

    const summary = records.reduce(
      (acc, row) => {
        acc.positiveCount += Number(row.positive_count || 0);
        acc.negativeCount += Number(row.negative_count || 0);
        acc.neutralCount += Number(row.neutral_count || 0);
        acc.totalMentions += Number(row.mention_count || 0);
        if (row.sentiment_score !== null && row.sentiment_score !== undefined) {
          acc.scores.push(Number(row.sentiment_score));
        }
        return acc;
      },
      { positiveCount: 0, negativeCount: 0, neutralCount: 0, totalMentions: 0, scores: [] }
    );

    const averageScore =
      summary.scores.length > 0
        ? Number((summary.scores.reduce((a, b) => a + b, 0) / summary.scores.length).toFixed(4))
        : null;

    return {
      records,
      summary: {
        positiveCount: summary.positiveCount,
        negativeCount: summary.negativeCount,
        neutralCount: summary.neutralCount,
        totalMentions: summary.totalMentions,
        averageScore,
      },
      databaseConfigured: true,
    };
  },

  async getSentimentByTicker(ticker) {
    if (!isDatabaseConfigured()) {
      return null;
    }

    const [latest, news, socialEngagement] = await Promise.all([
      SentimentModel.findLatestByTicker(ticker),
      NewsModel.findByTicker(ticker, { limit: 20 }),
      SocialPostModel.getEngagementStats(ticker),
    ]);

    return {
      ticker: ticker.toUpperCase(),
      latest,
      socialEngagement,
      newsCount: news.length,
    };
  },

  async getSentimentHistory(ticker, { limit = 60 } = {}) {
    if (!isDatabaseConfigured()) {
      return [];
    }
    return SentimentModel.findHistoryByTicker(ticker, { limit });
  },
};

export default sentimentService;
