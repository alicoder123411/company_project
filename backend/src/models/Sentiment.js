import { query } from '../config/database.js';

const SENTIMENT_SELECT = `
  df.id,
  a.ticker,
  a.name AS company_name,
  CASE
    WHEN COALESCE(df.total_social_posts, 0) > 0 AND COALESCE(df.total_news_articles, 0) > 0 THEN 'combined'
    WHEN COALESCE(df.total_news_articles, 0) > 0 THEN 'news'
    WHEN COALESCE(df.total_social_posts, 0) > 0 THEN 'social'
    ELSE 'combined'
  END AS source_type,
  COALESCE(df.news_average_sentiment, df.social_average_sentiment, 0) AS sentiment_score,
  CASE
    WHEN COALESCE(df.news_average_sentiment, df.social_average_sentiment, 0) > 0.05 THEN 'positive'
    WHEN COALESCE(df.news_average_sentiment, df.social_average_sentiment, 0) < -0.05 THEN 'negative'
    ELSE 'neutral'
  END AS sentiment_label,
  COALESCE(ROUND(COALESCE(df.news_positive_score, df.social_positive_score, 0) * (COALESCE(df.total_social_posts, 0) + COALESCE(df.total_news_articles, 0)))::int, 0) AS positive_count,
  COALESCE(ROUND(COALESCE(df.news_negative_score, df.social_negative_score, 0) * (COALESCE(df.total_social_posts, 0) + COALESCE(df.total_news_articles, 0)))::int, 0) AS negative_count,
  COALESCE(ROUND(COALESCE(df.news_neutral_score, df.social_neutral_score, 0) * (COALESCE(df.total_social_posts, 0) + COALESCE(df.total_news_articles, 0)))::int, 0) AS neutral_count,
  (COALESCE(df.total_social_posts, 0) + COALESCE(df.total_news_articles, 0))::int AS mention_count,
  (COALESCE(df.total_likes, 0) + COALESCE(df.total_reposts, 0))::int AS engagement_total,
  df.feature_date::timestamptz AS recorded_at,
  df.created_at
`;

export const SentimentModel = {
  async findLatestAll() {
    const sql = `
      SELECT DISTINCT ON (a.ticker)
        ${SENTIMENT_SELECT}
      FROM daily_features df
      JOIN assets a ON a.id = df.asset_id
      ORDER BY a.ticker, df.feature_date DESC;
    `;
    const result = await query(sql);
    return result.rows;
  },

  async findLatestByTicker(ticker) {
    const sql = `
      SELECT
        ${SENTIMENT_SELECT}
      FROM daily_features df
      JOIN assets a ON a.id = df.asset_id
      WHERE UPPER(a.ticker) = UPPER($1)
      ORDER BY df.feature_date DESC
      LIMIT 1;
    `;
    const result = await query(sql, [ticker]);
    return result.rows[0] || null;
  },

  async findHistoryByTicker(ticker, { limit = 60 } = {}) {
    const sql = `
      SELECT
        ${SENTIMENT_SELECT}
      FROM daily_features df
      JOIN assets a ON a.id = df.asset_id
      WHERE UPPER(a.ticker) = UPPER($1)
      ORDER BY df.feature_date ASC
      LIMIT $2;
    `;
    const result = await query(sql, [ticker, limit]);
    return result.rows;
  },
};

export default SentimentModel;
