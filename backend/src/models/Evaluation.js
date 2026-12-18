import { query } from '../config/database.js';

const EVALUATION_SELECT = `
  e.id,
  a.ticker,
  a.name AS company_name,
  COALESCE(mr.model_name, 'Model') AS model_name,
  COALESCE(mr.test_start_date, e.evaluation_date)::timestamptz AS evaluation_period_start,
  COALESCE(mr.test_end_date, e.evaluation_date)::timestamptz AS evaluation_period_end,
  COALESCE((e.metrics->>'mae')::numeric, e.absolute_error) AS mae,
  (e.metrics->>'rmse')::numeric AS rmse,
  (e.metrics->>'mape')::numeric AS mape,
  (e.metrics->>'r2')::numeric AS r2,
  (e.metrics->>'baseline_mae')::numeric AS baseline_mae,
  (e.metrics->>'baseline_rmse')::numeric AS baseline_rmse,
  (e.metrics->>'directional_accuracy')::numeric AS directional_accuracy,
  COALESCE(mr.testing_samples, 1) AS sample_size,
  TRUE AS is_out_of_sample,
  (e.metrics->'series_data') AS series_data,
  e.created_at AS evaluated_at,
  e.created_at
`;

export const EvaluationModel = {
  async findAll() {
    const sql = `
      SELECT ${EVALUATION_SELECT}
      FROM evaluation_results e
      JOIN assets a ON a.id = e.asset_id
      LEFT JOIN model_runs mr ON mr.id = e.model_run_id
      ORDER BY e.created_at DESC;
    `;
    const result = await query(sql);
    return result.rows;
  },

  async findByTicker(ticker) {
    const sql = `
      SELECT ${EVALUATION_SELECT}
      FROM evaluation_results e
      JOIN assets a ON a.id = e.asset_id
      LEFT JOIN model_runs mr ON mr.id = e.model_run_id
      WHERE UPPER(a.ticker) = UPPER($1)
      ORDER BY e.created_at DESC;
    `;
    const result = await query(sql, [ticker]);
    return result.rows;
  },

  async create(evaluation) {
    const assetRes = await query(
      'SELECT id FROM assets WHERE UPPER(ticker) = UPPER($1) LIMIT 1;',
      [evaluation.ticker]
    );
    const assetId = assetRes.rows[0]?.id;
    if (!assetId) {
      return null;
    }

    const startDate = evaluation.evaluation_period_start
      ? evaluation.evaluation_period_start.slice(0, 10)
      : new Date().toISOString().slice(0, 10);
    const endDate = evaluation.evaluation_period_end
      ? evaluation.evaluation_period_end.slice(0, 10)
      : startDate;

    const runRes = await query(
      `
        INSERT INTO model_runs (
          model_name,
          model_version,
          algorithm,
          test_start_date,
          test_end_date,
          testing_samples,
          metrics,
          model_status
        )
        VALUES ($1, '1.0.0', $1, $2, $3, $4, $5::jsonb, 'completed')
        RETURNING id;
      `,
      [
        evaluation.model_name || 'XGBoost',
        startDate,
        endDate,
        evaluation.sample_size || 0,
        JSON.stringify({
          mae: evaluation.mae,
          rmse: evaluation.rmse,
          directional_accuracy: evaluation.directional_accuracy,
        }),
      ]
    );
    const modelRunId = runRes.rows[0]?.id;

    const lastPoint =
      Array.isArray(evaluation.series_data) && evaluation.series_data.length > 0
        ? evaluation.series_data[evaluation.series_data.length - 1]
        : null;

    const evalRes = await query(
      `
        INSERT INTO evaluation_results (
          model_run_id,
          asset_id,
          evaluation_date,
          actual_price,
          predicted_price,
          absolute_error,
          metrics
        )
        VALUES ($1, $2, $3, $4, $5, $6, $7::jsonb)
        RETURNING *;
      `,
      [
        modelRunId,
        assetId,
        endDate,
        lastPoint?.actual ?? null,
        lastPoint?.predicted ?? null,
        evaluation.mae ?? null,
        JSON.stringify({
          mae: evaluation.mae,
          rmse: evaluation.rmse,
          mape: evaluation.mape ?? null,
          r2: evaluation.r2 ?? null,
          baseline_mae: evaluation.baseline_mae ?? null,
          baseline_rmse: evaluation.baseline_rmse ?? null,
          directional_accuracy: evaluation.directional_accuracy,
          series_data: evaluation.series_data || [],
        }),
      ]
    );

    return evalRes.rows[0];
  },
};

export default EvaluationModel;
