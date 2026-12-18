-- HengSeng Sentiment Price Prediction Agent
-- PostgreSQL Schema (all timestamps stored in UTC)

CREATE TABLE IF NOT EXISTS assets (
  id BIGSERIAL PRIMARY KEY,
  ticker VARCHAR(20) NOT NULL UNIQUE,
  name VARCHAR(255) NOT NULL,
  exchange VARCHAR(32) NOT NULL DEFAULT 'HKEX',
  currency VARCHAR(10) NOT NULL DEFAULT 'HKD',
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT (NOW() AT TIME ZONE 'UTC'),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT (NOW() AT TIME ZONE 'UTC')
);

CREATE TABLE IF NOT EXISTS ingestion_batches (
  id BIGSERIAL PRIMARY KEY,
  source VARCHAR(64) NOT NULL,
  data_type VARCHAR(64) NOT NULL,
  started_at TIMESTAMPTZ NOT NULL DEFAULT (NOW() AT TIME ZONE 'UTC'),
  completed_at TIMESTAMPTZ,
  status VARCHAR(32) NOT NULL DEFAULT 'running',
  records_fetched INTEGER NOT NULL DEFAULT 0,
  records_inserted INTEGER NOT NULL DEFAULT 0,
  records_failed INTEGER NOT NULL DEFAULT 0,
  error_message TEXT,
  metadata JSONB
);

CREATE TABLE IF NOT EXISTS price_bars (
  id BIGSERIAL PRIMARY KEY,
  asset_id BIGINT NOT NULL REFERENCES assets(id) ON DELETE CASCADE,
  timestamp TIMESTAMPTZ NOT NULL,
  interval VARCHAR(16) NOT NULL DEFAULT '1d',
  open NUMERIC(14, 4),
  high NUMERIC(14, 4),
  low NUMERIC(14, 4),
  close NUMERIC(14, 4),
  adjusted_close NUMERIC(14, 4),
  volume BIGINT,
  source VARCHAR(64) NOT NULL DEFAULT 'yfinance',
  created_at TIMESTAMPTZ NOT NULL DEFAULT (NOW() AT TIME ZONE 'UTC'),
  CONSTRAINT unique_price_bar UNIQUE (asset_id, timestamp, interval),
  CONSTRAINT valid_price_values CHECK (
    (open IS NULL OR open > 0)
    AND (high IS NULL OR high > 0)
    AND (low IS NULL OR low > 0)
    AND (close IS NULL OR close > 0)
    AND (adjusted_close IS NULL OR adjusted_close > 0)
    AND (volume IS NULL OR volume >= 0)
  )
);

CREATE TABLE IF NOT EXISTS social_posts (
  id BIGSERIAL PRIMARY KEY,
  asset_id BIGINT NOT NULL REFERENCES assets(id) ON DELETE CASCADE,
  ingestion_batch_id BIGINT REFERENCES ingestion_batches(id) ON DELETE SET NULL,
  platform VARCHAR(64) NOT NULL,
  external_post_id VARCHAR(255) NOT NULL,
  author_name VARCHAR(255),
  author_followers BIGINT,
  post_text TEXT NOT NULL,
  post_url TEXT,
  published_at TIMESTAMPTZ NOT NULL,
  collected_at TIMESTAMPTZ NOT NULL DEFAULT (NOW() AT TIME ZONE 'UTC'),
  likes BIGINT NOT NULL DEFAULT 0,
  reposts BIGINT NOT NULL DEFAULT 0,
  replies BIGINT NOT NULL DEFAULT 0,
  views BIGINT NOT NULL DEFAULT 0,
  raw_data JSONB,
  CONSTRAINT valid_social_metrics CHECK (
    (author_followers IS NULL OR author_followers >= 0)
    AND (likes IS NULL OR likes >= 0)
    AND (reposts IS NULL OR reposts >= 0)
    AND (replies IS NULL OR replies >= 0)
    AND (views IS NULL OR views >= 0)
  )
);

CREATE TABLE IF NOT EXISTS social_sentiment (
  id BIGSERIAL PRIMARY KEY,
  post_id BIGINT NOT NULL REFERENCES social_posts(id) ON DELETE CASCADE,
  model_name VARCHAR(128) NOT NULL,
  sentiment_label VARCHAR(20) NOT NULL,
  positive_score NUMERIC(6, 4),
  negative_score NUMERIC(6, 4),
  neutral_score NUMERIC(6, 4),
  confidence NUMERIC(6, 4),
  analyzed_at TIMESTAMPTZ NOT NULL DEFAULT (NOW() AT TIME ZONE 'UTC'),
  CONSTRAINT unique_post_model UNIQUE (post_id, model_name),
  CONSTRAINT valid_social_sentiment CHECK (sentiment_label IN ('positive', 'negative', 'neutral')),
  CONSTRAINT valid_social_scores CHECK (
    (positive_score IS NULL OR (positive_score >= 0 AND positive_score <= 1))
    AND (negative_score IS NULL OR (negative_score >= 0 AND negative_score <= 1))
    AND (neutral_score IS NULL OR (neutral_score >= 0 AND neutral_score <= 1))
    AND (confidence IS NULL OR (confidence >= 0 AND confidence <= 1))
  )
);

CREATE TABLE IF NOT EXISTS news_articles (
  id BIGSERIAL PRIMARY KEY,
  asset_id BIGINT NOT NULL REFERENCES assets(id) ON DELETE CASCADE,
  ingestion_batch_id BIGINT REFERENCES ingestion_batches(id) ON DELETE SET NULL,
  external_id VARCHAR(512),
  title TEXT NOT NULL,
  content TEXT,
  url TEXT NOT NULL,
  source_name VARCHAR(255) NOT NULL,
  published_at TIMESTAMPTZ NOT NULL,
  collected_at TIMESTAMPTZ NOT NULL DEFAULT (NOW() AT TIME ZONE 'UTC'),
  author VARCHAR(255),
  raw_data JSONB
);

CREATE TABLE IF NOT EXISTS news_sentiment (
  id BIGSERIAL PRIMARY KEY,
  article_id BIGINT NOT NULL REFERENCES news_articles(id) ON DELETE CASCADE,
  model_name VARCHAR(128) NOT NULL,
  sentiment_label VARCHAR(20) NOT NULL,
  positive_score NUMERIC(6, 4),
  negative_score NUMERIC(6, 4),
  neutral_score NUMERIC(6, 4),
  confidence NUMERIC(6, 4),
  analyzed_at TIMESTAMPTZ NOT NULL DEFAULT (NOW() AT TIME ZONE 'UTC'),
  CONSTRAINT unique_article_model UNIQUE (article_id, model_name),
  CONSTRAINT valid_news_sentiment CHECK (sentiment_label IN ('positive', 'negative', 'neutral')),
  CONSTRAINT valid_news_scores CHECK (
    (positive_score IS NULL OR (positive_score >= 0 AND positive_score <= 1))
    AND (negative_score IS NULL OR (negative_score >= 0 AND negative_score <= 1))
    AND (neutral_score IS NULL OR (neutral_score >= 0 AND neutral_score <= 1))
    AND (confidence IS NULL OR (confidence >= 0 AND confidence <= 1))
  )
);

CREATE TABLE IF NOT EXISTS daily_features (
  id BIGSERIAL PRIMARY KEY,
  asset_id BIGINT NOT NULL REFERENCES assets(id) ON DELETE CASCADE,
  feature_date DATE NOT NULL,
  open_price NUMERIC(14, 4),
  high_price NUMERIC(14, 4),
  low_price NUMERIC(14, 4),
  close_price NUMERIC(14, 4),
  daily_return NUMERIC(10, 6),
  price_change NUMERIC(14, 4),
  volume BIGINT,
  moving_average_7 NUMERIC(14, 4),
  moving_average_14 NUMERIC(14, 4),
  moving_average_30 NUMERIC(14, 4),
  volatility_7 NUMERIC(10, 6),
  rsi_14 NUMERIC(8, 4),
  social_positive_score NUMERIC(6, 4),
  social_negative_score NUMERIC(6, 4),
  social_neutral_score NUMERIC(6, 4),
  social_average_sentiment NUMERIC(6, 4),
  total_social_posts INTEGER NOT NULL DEFAULT 0,
  total_likes BIGINT NOT NULL DEFAULT 0,
  total_reposts BIGINT NOT NULL DEFAULT 0,
  news_positive_score NUMERIC(6, 4),
  news_negative_score NUMERIC(6, 4),
  news_neutral_score NUMERIC(6, 4),
  news_average_sentiment NUMERIC(6, 4),
  total_news_articles INTEGER NOT NULL DEFAULT 0,
  next_close_price NUMERIC(14, 4),
  next_trading_date DATE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT (NOW() AT TIME ZONE 'UTC'),
  CONSTRAINT unique_asset_feature_date UNIQUE (asset_id, feature_date)
);

CREATE TABLE IF NOT EXISTS model_runs (
  id BIGSERIAL PRIMARY KEY,
  model_name VARCHAR(128) NOT NULL,
  model_version VARCHAR(64) NOT NULL DEFAULT '1.0.0',
  algorithm VARCHAR(128),
  training_started_at TIMESTAMPTZ,
  training_completed_at TIMESTAMPTZ,
  training_start_date DATE,
  training_end_date DATE,
  test_start_date DATE,
  test_end_date DATE,
  training_samples INTEGER,
  testing_samples INTEGER,
  hyperparameters JSONB,
  metrics JSONB,
  model_status VARCHAR(32) NOT NULL DEFAULT 'completed',
  created_at TIMESTAMPTZ NOT NULL DEFAULT (NOW() AT TIME ZONE 'UTC')
);

CREATE TABLE IF NOT EXISTS predictions (
  id BIGSERIAL PRIMARY KEY,
  asset_id BIGINT NOT NULL REFERENCES assets(id) ON DELETE CASCADE,
  model_run_id BIGINT REFERENCES model_runs(id) ON DELETE SET NULL,
  prediction_timestamp TIMESTAMPTZ NOT NULL,
  prediction_date DATE NOT NULL,
  target_date DATE NOT NULL,
  predicted_close_price NUMERIC(14, 4),
  actual_close_price NUMERIC(14, 4),
  predicted_direction VARCHAR(16),
  actual_direction VARCHAR(16),
  confidence NUMERIC(6, 4),
  status VARCHAR(32) NOT NULL DEFAULT 'pending',
  CONSTRAINT valid_prediction_confidence CHECK (confidence IS NULL OR (confidence >= 0 AND confidence <= 1)),
  CONSTRAINT valid_prediction_price CHECK (predicted_close_price > 0),
  CONSTRAINT valid_prediction_status CHECK (status IN ('pending', 'evaluated', 'failed'))
);

CREATE TABLE IF NOT EXISTS evaluation_results (
  id BIGSERIAL PRIMARY KEY,
  model_run_id BIGINT REFERENCES model_runs(id) ON DELETE SET NULL,
  prediction_id BIGINT REFERENCES predictions(id) ON DELETE SET NULL,
  asset_id BIGINT NOT NULL REFERENCES assets(id) ON DELETE CASCADE,
  evaluation_date DATE NOT NULL,
  actual_price NUMERIC(14, 4),
  predicted_price NUMERIC(14, 4),
  absolute_error NUMERIC(14, 6),
  percentage_error NUMERIC(10, 6),
  direction_correct BOOLEAN,
  metrics JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT (NOW() AT TIME ZONE 'UTC')
);

-- Views
CREATE OR REPLACE VIEW latest_stock_prices AS
SELECT DISTINCT ON (a.id)
  a.ticker,
  a.name,
  pb.timestamp,
  pb.close,
  pb.volume
FROM assets a
JOIN price_bars pb ON pb.asset_id = a.id
ORDER BY a.id, pb.timestamp DESC;

CREATE OR REPLACE VIEW latest_predictions AS
SELECT DISTINCT ON (a.id)
  a.ticker,
  a.name,
  p.prediction_timestamp,
  p.prediction_date,
  p.target_date,
  p.predicted_close_price,
  p.actual_close_price,
  p.predicted_direction,
  p.status
FROM assets a
JOIN predictions p ON p.asset_id = a.id
ORDER BY a.id, p.prediction_timestamp DESC;

CREATE OR REPLACE VIEW asset_overview AS
SELECT
  a.id,
  a.ticker,
  a.name,
  a.exchange,
  (SELECT COUNT(*) FROM price_bars pb WHERE pb.asset_id = a.id) AS total_price_records,
  (SELECT COUNT(*) FROM social_posts sp WHERE sp.asset_id = a.id) AS total_social_posts,
  (SELECT COUNT(*) FROM news_articles na WHERE na.asset_id = a.id) AS total_news_articles
FROM assets a;

-- Indexes
CREATE INDEX IF NOT EXISTS idx_assets_ticker ON assets (ticker);
CREATE INDEX IF NOT EXISTS idx_price_bars_asset_ts ON price_bars (asset_id, timestamp DESC);
CREATE INDEX IF NOT EXISTS idx_social_posts_asset_pub ON social_posts (asset_id, published_at DESC);
CREATE INDEX IF NOT EXISTS idx_news_articles_asset_pub ON news_articles (asset_id, published_at DESC);
CREATE INDEX IF NOT EXISTS idx_daily_features_asset_date ON daily_features (asset_id, feature_date DESC);
CREATE INDEX IF NOT EXISTS idx_predictions_asset_ts ON predictions (asset_id, prediction_timestamp DESC);
CREATE INDEX IF NOT EXISTS idx_eval_results_asset_created ON evaluation_results (asset_id, created_at DESC);
