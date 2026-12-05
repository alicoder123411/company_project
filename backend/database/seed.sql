-- Initial reference seed data for HengSeng Sentiment Price Prediction Agent
-- NOTE: Only reference asset metadata is seeded here.
-- No fabricated historical prices, sentiment scores, news, or evaluation metrics are inserted.

INSERT INTO assets (ticker, company_name, exchange, sector, currency, is_reference_seed)
VALUES
  ('0700.HK', 'Tencent Holdings', 'HKEX', 'Technology & Communication Services', 'HKD', TRUE),
  ('9988.HK', 'Alibaba Group', 'HKEX', 'Consumer Cyclical & E-Commerce', 'HKD', TRUE),
  ('3690.HK', 'Meituan', 'HKEX', 'Consumer Cyclical & Local Services', 'HKD', TRUE),
  ('9618.HK', 'JD.com', 'HKEX', 'Consumer Cyclical & E-Commerce', 'HKD', TRUE),
  ('1810.HK', 'Xiaomi Corporation', 'HKEX', 'Technology & Consumer Electronics', 'HKD', TRUE)
ON CONFLICT (ticker) DO NOTHING;
