import { query } from '../config/database.js';

export const SocialPostModel = {
  async findByTicker(ticker, { limit = 50 } = {}) {
    const sql = `
      SELECT
        sp.id,
        a.ticker,
        sp.platform,
        sp.external_post_id AS external_id,
        sp.author_name AS author_handle,
        sp.post_text AS content,
        sp.likes AS likes_count,
        sp.replies AS comments_count,
        sp.reposts AS shares_count,
        (COALESCE(ss.positive_score, 0) - COALESCE(ss.negative_score, 0)) AS sentiment_score,
        ss.sentiment_label,
        sp.published_at AS posted_at,
        sp.collected_at AS created_at
      FROM social_posts sp
      JOIN assets a ON a.id = sp.asset_id
      LEFT JOIN LATERAL (
        SELECT sentiment_label, positive_score, negative_score
        FROM social_sentiment
        WHERE post_id = sp.id
        ORDER BY analyzed_at DESC
        LIMIT 1
      ) ss ON true
      WHERE UPPER(a.ticker) = UPPER($1)
      ORDER BY sp.published_at DESC
      LIMIT $2;
    `;
    const result = await query(sql, [ticker, limit]);
    return result.rows;
  },

  async getEngagementStats(ticker) {
    const sql = `
      SELECT
        COUNT(*)::int AS total_posts,
        COALESCE(SUM(sp.likes), 0)::int AS total_likes,
        COALESCE(SUM(sp.replies), 0)::int AS total_comments,
        COALESCE(SUM(sp.reposts), 0)::int AS total_shares
      FROM social_posts sp
      JOIN assets a ON a.id = sp.asset_id
      WHERE UPPER(a.ticker) = UPPER($1);
    `;
    const result = await query(sql, [ticker]);
    return result.rows[0] || {
      total_posts: 0,
      total_likes: 0,
      total_comments: 0,
      total_shares: 0,
    };
  },
};

export default SocialPostModel;
