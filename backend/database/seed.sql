-- Initial HKEX reference seed data for HengSeng Sentiment Price Prediction Agent
-- Only reference asset metadata is seeded here (no fabricated prices, sentiment, or metrics).

INSERT INTO assets (ticker, name, exchange, currency, is_active)
VALUES
  ('0700.HK', 'Tencent Holdings', 'HKEX', 'HKD', TRUE),
  ('9988.HK', 'Alibaba Group', 'HKEX', 'HKD', TRUE),
  ('3690.HK', 'Meituan', 'HKEX', 'HKD', TRUE),
  ('9618.HK', 'JD.com', 'HKEX', 'HKD', TRUE),
  ('1810.HK', 'Xiaomi Corporation', 'HKEX', 'HKD', TRUE)
ON CONFLICT (ticker) DO NOTHING;
