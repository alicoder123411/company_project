import { query } from '../config/database.js';

export const NewsModel = {
  async findAll({ limit = 50 } = {}) {
    const sql = `
      SELECT
        n.id,
        a.ticker,
        a.name AS company_name,
        n.title,
        n.source_name AS source,
        n.url,
        LEFT(n.content, 280) AS summary,
        (COALESCE(ns.positive_score, 0) - COALESCE(ns.negative_score, 0)) AS sentiment_score,
        ns.sentiment_label,
        NULL::text AS predicted_direction,
        n.published_at,
        n.collected_at AS created_at
      FROM news_articles n
      JOIN assets a ON a.id = n.asset_id
      LEFT JOIN LATERAL (
        SELECT sentiment_label, positive_score, negative_score
        FROM news_sentiment
        WHERE article_id = n.id
        ORDER BY analyzed_at DESC
        LIMIT 1
      ) ns ON true
      ORDER BY n.published_at DESC
      LIMIT $1;
    `;
    const result = await query(sql, [limit]);
    return result.rows;
  },

  async findByTicker(ticker, { limit = 50 } = {}) {
    const sql = `
      SELECT
        n.id,
        a.ticker,
        a.name AS company_name,
        n.title,
        n.source_name AS source,
        n.url,
        LEFT(n.content, 280) AS summary,
        (COALESCE(ns.positive_score, 0) - COALESCE(ns.negative_score, 0)) AS sentiment_score,
        ns.sentiment_label,
        NULL::text AS predicted_direction,
        n.published_at,
        n.collected_at AS created_at
      FROM news_articles n
      JOIN assets a ON a.id = n.asset_id
      LEFT JOIN LATERAL (
        SELECT sentiment_label, positive_score, negative_score
        FROM news_sentiment
        WHERE article_id = n.id
        ORDER BY analyzed_at DESC
        LIMIT 1
      ) ns ON true
      WHERE UPPER(a.ticker) = UPPER($1)
      ORDER BY n.published_at DESC
      LIMIT $2;
    `;
    const result = await query(sql, [ticker, limit]);
    return result.rows;
  },
};

export default NewsModel;
