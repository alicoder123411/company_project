import aiService from './aiService.js';
import { isDatabaseConfigured, query } from '../config/database.js';

const persistTickerIngestion = async (ticker, payload) => {
  if (!isDatabaseConfigured()) {
    return { persisted: false, articlesSaved: 0, postsSaved: 0 };
  }

  const assetRes = await query(
    'SELECT id FROM assets WHERE UPPER(ticker) = UPPER($1) LIMIT 1;',
    [ticker]
  );
  const assetId = assetRes.rows[0]?.id;
  if (!assetId) {
    return { persisted: false, articlesSaved: 0, postsSaved: 0 };
  }

  const market = payload?.market_data;
  if (market?.current_price && market?.observed_at) {
    await query(
      `
        INSERT INTO price_bars (asset_id, timestamp, interval, close, source)
        VALUES ($1, $2, '1d', $3, 'yfinance')
        ON CONFLICT (asset_id, timestamp, interval)
        DO UPDATE SET close = EXCLUDED.close;
      `,
      [assetId, market.observed_at, market.current_price]
    );
  }

  const articles = payload?.news?.articles || [];
  let articlesSaved = 0;

  for (const article of articles) {
    if (!article.url) continue;

    const existing = await query(
      'SELECT id FROM news_articles WHERE asset_id = $1 AND url = $2 LIMIT 1;',
      [assetId, article.url]
    );

    let articleId = existing.rows[0]?.id;
    if (!articleId) {
      const inserted = await query(
        `
          INSERT INTO news_articles (
            asset_id, external_id, title, content, url, source_name, published_at, author
          )
          VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
          RETURNING id;
        `,
        [
          assetId,
          article.external_id || article.url,
          article.title || 'Untitled',
          article.summary || '',
          article.url,
          article.source_name || 'NewsAPI',
          article.published_at || new Date().toISOString(),
          article.author || null,
        ]
      );
      articleId = inserted.rows[0]?.id;
      articlesSaved += 1;
    }

    if (articleId && article.sentiment_label) {
      await query(
        `
          INSERT INTO news_sentiment (
            article_id, model_name, sentiment_label, positive_score, negative_score, neutral_score, confidence
          )
          VALUES ($1, $2, $3, $4, $5, $6, $7)
          ON CONFLICT (article_id, model_name)
          DO UPDATE SET
            sentiment_label = EXCLUDED.sentiment_label,
            positive_score = EXCLUDED.positive_score,
            negative_score = EXCLUDED.negative_score,
            neutral_score = EXCLUDED.neutral_score,
            confidence = EXCLUDED.confidence,
            analyzed_at = NOW();
        `,
        [
          articleId,
          article.model_name || 'ProsusAI/finbert',
          article.sentiment_label,
          article.positive_score ?? 0,
          article.negative_score ?? 0,
          article.neutral_score ?? 0,
          article.confidence ?? 0.5,
        ]
      );
    }
  }

  const posts = payload?.social?.posts || [];
  let postsSaved = 0;

  for (const post of posts) {
    if (!post.external_post_id || !post.post_text) continue;

    const existingPost = await query(
      'SELECT id FROM social_posts WHERE asset_id = $1 AND platform = $2 AND external_post_id = $3 LIMIT 1;',
      [assetId, post.platform || 'apify', post.external_post_id]
    );

    let postId = existingPost.rows[0]?.id;
    if (!postId) {
      const insertedPost = await query(
        `
          INSERT INTO social_posts (
            asset_id, platform, external_post_id, author_name, author_followers, post_text, post_url, published_at, likes, reposts, replies, views
          )
          VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)
          RETURNING id;
        `,
        [
          assetId,
          post.platform || 'apify',
          post.external_post_id,
          post.author_name || null,
          post.author_followers ?? null,
          post.post_text,
          post.post_url || null,
          post.published_at || new Date().toISOString(),
          post.likes ?? 0,
          post.reposts ?? 0,
          post.replies ?? 0,
          post.views ?? 0,
        ]
      );
      postId = insertedPost.rows[0]?.id;
      postsSaved += 1;
    }

    if (postId && post.sentiment_label) {
      await query(
        `
          INSERT INTO social_sentiment (
            post_id, model_name, sentiment_label, positive_score, negative_score, neutral_score, confidence
          )
          VALUES ($1, $2, $3, $4, $5, $6, $7)
          ON CONFLICT (post_id, model_name)
          DO UPDATE SET
            sentiment_label = EXCLUDED.sentiment_label,
            positive_score = EXCLUDED.positive_score,
            negative_score = EXCLUDED.negative_score,
            neutral_score = EXCLUDED.neutral_score,
            confidence = EXCLUDED.confidence,
            analyzed_at = NOW();
        `,
        [
          postId,
          post.model_name || 'ProsusAI/finbert',
          post.sentiment_label,
          post.positive_score ?? 0,
          post.negative_score ?? 0,
          post.neutral_score ?? 0,
          post.confidence ?? 0.5,
        ]
      );
    }
  }

  const newsAggRes = await query(
    `
      SELECT
        COUNT(*)::int AS total_articles,
        COALESCE(AVG(ns.positive_score), 0) AS avg_pos,
        COALESCE(AVG(ns.negative_score), 0) AS avg_neg,
        COALESCE(AVG(ns.neutral_score), 0) AS avg_neu,
        COALESCE(AVG(COALESCE(ns.positive_score, 0) - COALESCE(ns.negative_score, 0)), 0) AS avg_sent
      FROM news_articles na
      JOIN news_sentiment ns ON ns.article_id = na.id
      WHERE na.asset_id = $1;
    `,
    [assetId]
  );

  const socialAggRes = await query(
    `
      SELECT
        COUNT(*)::int AS total_posts,
        COALESCE(SUM(sp.likes), 0)::bigint AS total_likes,
        COALESCE(SUM(sp.reposts), 0)::bigint AS total_reposts,
        COALESCE(AVG(ss.positive_score), 0) AS avg_pos,
        COALESCE(AVG(ss.negative_score), 0) AS avg_neg,
        COALESCE(AVG(ss.neutral_score), 0) AS avg_neu,
        COALESCE(AVG(COALESCE(ss.positive_score, 0) - COALESCE(ss.negative_score, 0)), 0) AS avg_sent
      FROM social_posts sp
      JOIN social_sentiment ss ON ss.post_id = sp.id
      WHERE sp.asset_id = $1;
    `,
    [assetId]
  );

  const newsAgg = newsAggRes.rows[0];
  const socialAgg = socialAggRes.rows[0];

  if ((newsAgg && newsAgg.total_articles > 0) || (socialAgg && socialAgg.total_posts > 0)) {
    const featureDate = new Date().toISOString().slice(0, 10);
    await query(
      `
        INSERT INTO daily_features (
          asset_id,
          feature_date,
          close_price,
          social_positive_score,
          social_negative_score,
          social_neutral_score,
          social_average_sentiment,
          total_social_posts,
          total_likes,
          total_reposts,
          news_positive_score,
          news_negative_score,
          news_neutral_score,
          news_average_sentiment,
          total_news_articles
        )
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15)
        ON CONFLICT (asset_id, feature_date)
        DO UPDATE SET
          close_price = COALESCE(EXCLUDED.close_price, daily_features.close_price),
          social_positive_score = EXCLUDED.social_positive_score,
          social_negative_score = EXCLUDED.social_negative_score,
          social_neutral_score = EXCLUDED.social_neutral_score,
          social_average_sentiment = EXCLUDED.social_average_sentiment,
          total_social_posts = EXCLUDED.total_social_posts,
          total_likes = EXCLUDED.total_likes,
          total_reposts = EXCLUDED.total_reposts,
          news_positive_score = EXCLUDED.news_positive_score,
          news_negative_score = EXCLUDED.news_negative_score,
          news_neutral_score = EXCLUDED.news_neutral_score,
          news_average_sentiment = EXCLUDED.news_average_sentiment,
          total_news_articles = EXCLUDED.total_news_articles;
      `,
      [
        assetId,
        featureDate,
        market?.current_price ?? null,
        socialAgg?.total_posts > 0 ? socialAgg.avg_pos : null,
        socialAgg?.total_posts > 0 ? socialAgg.avg_neg : null,
        socialAgg?.total_posts > 0 ? socialAgg.avg_neu : null,
        socialAgg?.total_posts > 0 ? socialAgg.avg_sent : null,
        socialAgg?.total_posts ?? 0,
        socialAgg?.total_likes ?? 0,
        socialAgg?.total_reposts ?? 0,
        newsAgg?.total_articles > 0 ? newsAgg.avg_pos : null,
        newsAgg?.total_articles > 0 ? newsAgg.avg_neg : null,
        newsAgg?.total_articles > 0 ? newsAgg.avg_neu : null,
        newsAgg?.total_articles > 0 ? newsAgg.avg_sent : null,
        newsAgg?.total_articles ?? 0,
      ]
    );
  }

  return { persisted: true, articlesSaved, postsSaved };
};

export const ingestionService = {
  async runIngestion({ ticker = null } = {}) {
    let tickers = [];
    if (ticker) {
      tickers = [ticker.trim().toUpperCase()];
    } else if (isDatabaseConfigured()) {
      const res = await query('SELECT ticker FROM assets WHERE is_active = TRUE ORDER BY ticker ASC;');
      tickers = res.rows.map((r) => r.ticker);
    } else {
      tickers = ['0700.HK'];
    }

    const results = {};
    let totalArticlesSaved = 0;
    let totalPostsSaved = 0;
    let anyExecuted = false;

    for (const symbol of tickers) {
      const aiResult = await aiService.runIngestion({ ticker: symbol });
      if (aiResult.ok && aiResult.data) {
        anyExecuted = true;
        const dbSummary = await persistTickerIngestion(symbol, aiResult.data);
        totalArticlesSaved += dbSummary.articlesSaved;
        totalPostsSaved += dbSummary.postsSaved;
        results[symbol] = {
          ok: true,
          articlesFetched: aiResult.data?.news?.count || 0,
          articlesSaved: dbSummary.articlesSaved,
          postsFetched: aiResult.data?.social?.count || 0,
          postsSaved: dbSummary.postsSaved,
          currentPrice: aiResult.data?.market_data?.current_price ?? null,
        };
      } else {
        results[symbol] = {
          ok: false,
          status: aiResult.integrationStatus,
          message: aiResult.message,
        };
      }
    }

    return {
      executed: anyExecuted,
      totalArticlesSaved,
      totalPostsSaved,
      results,
      message: anyExecuted
        ? `Ingestion completed (${totalArticlesSaved} new articles, ${totalPostsSaved} new social posts saved)`
        : 'AI ingestion endpoint is currently unavailable or pending implementation',
    };
  },

  async getStatus() {
    const [aiStatus, matrix] = await Promise.all([
      aiService.getIngestionStatus(),
      aiService.getIntegrationMatrix(),
    ]);

    return {
      aiServiceReachable: matrix.reachable,
      ingestionEndpointStatus: aiStatus.integrationStatus,
      ingestionData: aiStatus.ok ? aiStatus.data : null,
      message: aiStatus.ok ? 'Ingestion status retrieved' : aiStatus.message,
      capabilities: matrix.capabilities,
    };
  },
};

export default ingestionService;
