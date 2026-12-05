-- HengSeng Sentiment Price Prediction Agent
-- PostgreSQL Schema (all timestamps stored in UTC)

CREATE TABLE IF NOT EXISTS assets (
  id SERIAL PRIMARY KEY,
  ticker VARCHAR(20) NOT NULL UNIQUE,
  company_name VARCHAR(255) NOT NULL,
  exchange VARCHAR(32) NOT NULL DEFAULT 'HKEX',
  sector VARCHAR(128),
  currency VARCHAR(10) NOT NULL DEFAULT 'HKD',
  latest_price NUMERIC(14, 4),
  price_updated_at TIMESTAMPTZ,
  is_reference_seed BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT (NOW() AT TIME ZONE 'UTC'),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT (NOW() AT TIME ZONE 'UTC')
);

CREATE TABLE IF NOT EXISTS social_posts (
  id SERIAL PRIMARY KEY,
  ticker VARCHAR(20) NOT NULL REFERENCES assets(ticker) ON DELETE CASCADE,
  platform VARCHAR(64) NOT NULL,
  external_id VARCHAR(255) NOT NULL,
  author_handle VARCHAR(255),
  content TEXT NOT NULL,
  likes_count INTEGER NOT NULL DEFAULT 0,
  comments_count INTEGER NOT NULL DEFAULT 0,
  shares_count INTEGER NOT NULL DEFAULT 0,
  sentiment_score NUMERIC(6, 4),
  sentiment_label VARCHAR(20),
  posted_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT (NOW() AT TIME ZONE 'UTC'),
  CONSTRAINT uq_social_post_platform_ext UNIQUE (platform, external_id)
);

CREATE TABLE IF NOT EXISTS sentiment_records (
  id SERIAL PRIMARY KEY,
  ticker VARCHAR(20) NOT NULL REFERENCES assets(ticker) ON DELETE CASCADE,
  source_type VARCHAR(32) NOT NULL DEFAULT 'combined',
  sentiment_score NUMERIC(6, 4) NOT NULL,
  sentiment_label VARCHAR(20) NOT NULL,
  positive_count INTEGER NOT NULL DEFAULT 0,
  negative_count INTEGER NOT NULL DEFAULT 0,
  neutral_count INTEGER NOT NULL DEFAULT 0,
  mention_count INTEGER NOT NULL DEFAULT 0,
  engagement_total INTEGER NOT NULL DEFAULT 0,
  recorded_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT (NOW() AT TIME ZONE 'UTC'),
  CONSTRAINT uq_sentiment_ticker_source_time UNIQUE (ticker, source_type, recorded_at)
);

CREATE TABLE IF NOT EXISTS news_articles (
  id SERIAL PRIMARY KEY,
  ticker VARCHAR(20) NOT NULL REFERENCES assets(ticker) ON DELETE CASCADE,
  title TEXT NOT NULL,
  source VARCHAR(255) NOT NULL,
  url TEXT NOT NULL UNIQUE,
  summary TEXT,
  sentiment_score NUMERIC(6, 4),
  sentiment_label VARCHAR(20),
  predicted_direction VARCHAR(16),
  published_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT (NOW() AT TIME ZONE 'UTC')
);

CREATE TABLE IF NOT EXISTS predictions (
  id SERIAL PRIMARY KEY,
  ticker VARCHAR(20) NOT NULL REFERENCES assets(ticker) ON DELETE CASCADE,
  current_price NUMERIC(14, 4),
  predicted_price NUMERIC(14, 4),
  predicted_direction VARCHAR(16) NOT NULL,
  predicted_change_pct NUMERIC(8, 4),
  confidence_score NUMERIC(6, 4),
  support_level NUMERIC(14, 4),
  resistance_level NUMERIC(14, 4),
  model_name VARCHAR(128),
  model_version VARCHAR(64),
  horizon VARCHAR(32) NOT NULL DEFAULT 'next_period',
  predicted_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT (NOW() AT TIME ZONE 'UTC')
);

CREATE TABLE IF NOT EXISTS model_evaluations (
  id SERIAL PRIMARY KEY,
  ticker VARCHAR(20) NOT NULL REFERENCES assets(ticker) ON DELETE CASCADE,
  model_name VARCHAR(128) NOT NULL,
  evaluation_period_start TIMESTAMPTZ NOT NULL,
  evaluation_period_end TIMESTAMPTZ NOT NULL,
  mae NUMERIC(14, 6),
  rmse NUMERIC(14, 6),
  directional_accuracy NUMERIC(6, 4),
  sample_size INTEGER NOT NULL DEFAULT 0,
  is_out_of_sample BOOLEAN NOT NULL DEFAULT TRUE,
  series_data JSONB,
  evaluated_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT (NOW() AT TIME ZONE 'UTC')
);

-- Indexes for ticker and timestamp queries
CREATE INDEX IF NOT EXISTS idx_assets_ticker ON assets (ticker);
CREATE INDEX IF NOT EXISTS idx_social_posts_ticker_posted_at ON social_posts (ticker, posted_at DESC);
CREATE INDEX IF NOT EXISTS idx_sentiment_records_ticker_recorded_at ON sentiment_records (ticker, recorded_at DESC);
CREATE INDEX IF NOT EXISTS idx_news_articles_ticker_published_at ON news_articles (ticker, published_at DESC);
CREATE INDEX IF NOT EXISTS idx_predictions_ticker_predicted_at ON predictions (ticker, predicted_at DESC);
CREATE INDEX IF NOT EXISTS idx_model_evaluations_ticker_evaluated_at ON model_evaluations (ticker, evaluated_at DESC);
