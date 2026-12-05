import { query } from '../config/database.js';

export const AssetModel = {
  async findAll({ search = '', exchange = '' } = {}) {
    const conditions = [];
    const params = [];

    if (search) {
      params.push(`%${search.trim()}%`);
      conditions.push(`(a.ticker ILIKE $${params.length} OR a.name ILIKE $${params.length})`);
    }

    if (exchange) {
      params.push(exchange.trim());
      conditions.push(`a.exchange = $${params.length}`);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    const sql = `
      SELECT
        a.id,
        a.ticker,
        a.name AS company_name,
        a.exchange,
        a.currency,
        a.is_active,
        a.created_at,
        a.updated_at,
        lsp.close AS latest_price,
        lsp.timestamp AS price_updated_at,
        COALESCE(df.social_average_sentiment, df.news_average_sentiment) AS sentiment_score,
        CASE
          WHEN COALESCE(df.social_average_sentiment, df.news_average_sentiment) > 0.05 THEN 'positive'
          WHEN COALESCE(df.social_average_sentiment, df.news_average_sentiment) < -0.05 THEN 'negative'
          WHEN COALESCE(df.social_average_sentiment, df.news_average_sentiment) IS NOT NULL THEN 'neutral'
          ELSE NULL
        END AS sentiment_label,
        (COALESCE(df.total_social_posts, 0) + COALESCE(df.total_news_articles, 0)) AS mention_count,
        lp.predicted_close_price AS predicted_price,
        lp.predicted_direction,
        CASE
          WHEN lsp.close > 0 AND lp.predicted_close_price IS NOT NULL
            THEN ROUND(((lp.predicted_close_price - lsp.close) / lsp.close) * 100, 4)
          ELSE NULL
        END AS predicted_change_pct,
        lp.prediction_timestamp AS predicted_at
      FROM assets a
      LEFT JOIN latest_stock_prices lsp ON lsp.ticker = a.ticker
      LEFT JOIN LATERAL (
        SELECT
          social_average_sentiment,
          news_average_sentiment,
          total_social_posts,
          total_news_articles
        FROM daily_features
        WHERE asset_id = a.id
        ORDER BY feature_date DESC
        LIMIT 1
      ) df ON true
      LEFT JOIN latest_predictions lp ON lp.ticker = a.ticker
      ${whereClause}
      ORDER BY a.ticker ASC;
    `;

    const result = await query(sql, params);
    return result.rows;
  },

  async findByTicker(ticker) {
    const sql = `
      SELECT
        a.id,
        a.ticker,
        a.name AS company_name,
        a.exchange,
        a.currency,
        a.is_active,
        a.created_at,
        a.updated_at,
        lsp.close AS latest_price,
        lsp.timestamp AS price_updated_at
      FROM assets a
      LEFT JOIN latest_stock_prices lsp ON lsp.ticker = a.ticker
      WHERE UPPER(a.ticker) = UPPER($1)
      LIMIT 1;
    `;
    const result = await query(sql, [ticker]);
    return result.rows[0] || null;
  },
};

export default AssetModel;
