import AssetModel from '../models/Asset.js';
import SentimentModel from '../models/Sentiment.js';
import PredictionModel from '../models/Prediction.js';
import NewsModel from '../models/News.js';
import { isDatabaseConfigured } from '../config/database.js';

export const dashboardService = {
  async getSummary() {
    if (!isDatabaseConfigured()) {
      return {
        totalTrackedAssets: 0,
        totalSocialMentions: 0,
        overallSentiment: null,
        totalPredictions: 0,
        latestNews: [],
        databaseConfigured: false,
      };
    }

    const [assets, sentiments, predictions, latestNews] = await Promise.all([
      AssetModel.findAll(),
      SentimentModel.findLatestAll(),
      PredictionModel.findAll({ limit: 100 }),
      NewsModel.findAll({ limit: 5 }),
    ]);

    const totalSocialMentions = sentiments.reduce(
      (sum, row) => sum + Number(row.mention_count || 0),
      0
    );

    const validScores = sentiments
      .map((row) => row.sentiment_score)
      .filter((score) => score !== null && score !== undefined)
      .map(Number);

    const overallSentiment =
      validScores.length > 0
        ? Number((validScores.reduce((a, b) => a + b, 0) / validScores.length).toFixed(4))
        : null;

    return {
      totalTrackedAssets: assets.length,
      totalSocialMentions,
      overallSentiment,
      totalPredictions: predictions.length,
      latestNews,
      databaseConfigured: true,
    };
  },

  async getRankings() {
    if (!isDatabaseConfigured()) {
      return {
        topPositive: [],
        topNegative: [],
        allRanked: [],
      };
    }

    const assets = await AssetModel.findAll();
    const withSentiment = assets.filter(
      (a) => a.sentiment_score !== null && a.sentiment_score !== undefined
    );

    const sortedDesc = [...withSentiment].sort(
      (a, b) => Number(b.sentiment_score) - Number(a.sentiment_score)
    );
    const sortedAsc = [...withSentiment].sort(
      (a, b) => Number(a.sentiment_score) - Number(b.sentiment_score)
    );

    return {
      topPositive: sortedDesc.slice(0, 5),
      topNegative: sortedAsc.slice(0, 5),
      allRanked: assets,
    };
  },

  async getCharts() {
    if (!isDatabaseConfigured()) {
      return {
        sentimentDistribution: [],
        priceTrend: [],
        directionBreakdown: [],
      };
    }

    const [assets, sentiments, predictions] = await Promise.all([
      AssetModel.findAll(),
      SentimentModel.findLatestAll(),
      PredictionModel.findAll({ limit: 100 }),
    ]);

    const sentimentDistribution = sentiments.reduce(
      (acc, row) => {
        acc.positive += Number(row.positive_count || 0);
        acc.negative += Number(row.negative_count || 0);
        acc.neutral += Number(row.neutral_count || 0);
        return acc;
      },
      { positive: 0, negative: 0, neutral: 0 }
    );

    const priceTrend = assets
      .filter((a) => a.latest_price !== null && a.latest_price !== undefined)
      .map((a) => ({
        ticker: a.ticker,
        companyName: a.company_name,
        price: Number(a.latest_price),
        predictedPrice: a.predicted_price !== null ? Number(a.predicted_price) : null,
      }));

    const directionCounts = predictions.reduce((acc, p) => {
      const dir = (p.predicted_direction || 'UNKNOWN').toUpperCase();
      acc[dir] = (acc[dir] || 0) + 1;
      return acc;
    }, {});

    const directionBreakdown = Object.entries(directionCounts).map(([direction, count]) => ({
      direction,
      count,
    }));

    return {
      sentimentDistribution: [
        { name: 'Positive', value: sentimentDistribution.positive },
        { name: 'Neutral', value: sentimentDistribution.neutral },
        { name: 'Negative', value: sentimentDistribution.negative },
      ],
      priceTrend,
      directionBreakdown,
    };
  },
};

export default dashboardService;
