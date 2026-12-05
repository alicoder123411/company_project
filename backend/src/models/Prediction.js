import { query } from '../config/database.js';

export const PredictionModel = {
  async findAll({ limit = 50 } = {}) {
    const sql = `
      SELECT
        p.id,
        a.ticker,
        a.name AS company_name,
        COALESCE(p.actual_close_price, lsp.close) AS current_price,
        p.predicted_close_price AS predicted_price,
        p.predicted_direction,
        CASE
          WHEN COALESCE(p.actual_close_price, lsp.close) > 0 AND p.predicted_close_price IS NOT NULL
            THEN ROUND(((p.predicted_close_price - COALESCE(p.actual_close_price, lsp.close)) / COALESCE(p.actual_close_price, lsp.close)) * 100, 4)
          ELSE NULL
        END AS predicted_change_pct,
        p.confidence AS confidence_score,
        NULL::numeric AS support_level,
        NULL::numeric AS resistance_level,
        mr.model_name,
        mr.model_version,
        'next_period'::text AS horizon,
        p.prediction_timestamp AS predicted_at,
        p.prediction_timestamp AS created_at
      FROM predictions p
      JOIN assets a ON a.id = p.asset_id
      LEFT JOIN model_runs mr ON mr.id = p.model_run_id
      LEFT JOIN latest_stock_prices lsp ON lsp.ticker = a.ticker
      ORDER BY p.prediction_timestamp DESC
      LIMIT $1;
    `;
    const result = await query(sql, [limit]);
    return result.rows;
  },

  async findByTicker(ticker, { limit = 30 } = {}) {
    const sql = `
      SELECT
        p.id,
        a.ticker,
        a.name AS company_name,
        COALESCE(p.actual_close_price, lsp.close) AS current_price,
        p.predicted_close_price AS predicted_price,
        p.predicted_direction,
        CASE
          WHEN COALESCE(p.actual_close_price, lsp.close) > 0 AND p.predicted_close_price IS NOT NULL
            THEN ROUND(((p.predicted_close_price - COALESCE(p.actual_close_price, lsp.close)) / COALESCE(p.actual_close_price, lsp.close)) * 100, 4)
          ELSE NULL
        END AS predicted_change_pct,
        p.confidence AS confidence_score,
        NULL::numeric AS support_level,
        NULL::numeric AS resistance_level,
        mr.model_name,
        mr.model_version,
        'next_period'::text AS horizon,
        p.prediction_timestamp AS predicted_at,
        p.prediction_timestamp AS created_at
      FROM predictions p
      JOIN assets a ON a.id = p.asset_id
      LEFT JOIN model_runs mr ON mr.id = p.model_run_id
      LEFT JOIN latest_stock_prices lsp ON lsp.ticker = a.ticker
      WHERE UPPER(a.ticker) = UPPER($1)
      ORDER BY p.prediction_timestamp DESC
      LIMIT $2;
    `;
    const result = await query(sql, [ticker, limit]);
    return result.rows;
  },

  async create(prediction) {
    const assetRes = await query(
      'SELECT id FROM assets WHERE UPPER(ticker) = UPPER($1) LIMIT 1;',
      [prediction.ticker]
    );
    const assetId = assetRes.rows[0]?.id;
    if (!assetId) {
      return null;
    }

    const sql = `
      INSERT INTO predictions (
        asset_id,
        prediction_timestamp,
        prediction_date,
        target_date,
        predicted_close_price,
        actual_close_price,
        predicted_direction,
        confidence,
        status
      )
      VALUES ($1, $2, ($2::timestamptz AT TIME ZONE 'UTC')::date, (($2::timestamptz AT TIME ZONE 'UTC')::date + INTERVAL '1 day')::date, $3, $4, $5, $6, 'pending')
      RETURNING *;
    `;
    const params = [
      assetId,
      prediction.predicted_at ?? new Date().toISOString(),
      prediction.predicted_price ?? null,
      prediction.current_price ?? null,
      prediction.predicted_direction ?? null,
      prediction.confidence_score ?? null,
    ];
    const result = await query(sql, params);
    return result.rows[0];
  },
};

export default PredictionModel;
