import { useState, useEffect, useCallback } from 'react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';
import { getEvaluations, runEvaluation } from '../services/evaluationApi.js';
import useAssets from '../hooks/useAssets.js';
import { extractApiError } from '../services/api.js';
import Loader from '../components/common/Loader.jsx';
import ErrorMessage from '../components/common/ErrorMessage.jsx';
import StatusBadge from '../components/common/StatusBadge.jsx';
import { formatShortDate } from '../utils/formatDate.js';
import { formatScore, formatPercent } from '../utils/formatNumber.js';

const Evaluation = () => {
  const [evaluations, setEvaluations] = useState([]);
  const [ticker, setTicker] = useState('0700.HK');
  const [loading, setLoading] = useState(true);
  const [running, setRunning] = useState(false);
  const [actionMessage, setActionMessage] = useState(null);
  const [error, setError] = useState(null);
  const { assets } = useAssets();

  const loadEvaluations = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await getEvaluations();
      setEvaluations(response.data || []);
    } catch (err) {
      setError(extractApiError(err, 'Failed to load model evaluation metrics'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadEvaluations();
  }, [loadEvaluations]);

  const handleRunEvaluation = async (e) => {
    e.preventDefault();
    if (!ticker.trim()) return;
    setRunning(true);
    setActionMessage(null);
    try {
      const res = await runEvaluation(ticker.trim());
      setActionMessage({ type: 'info', text: res.message || 'Evaluation completed.' });
      await loadEvaluations();
    } catch (err) {
      setActionMessage({
        type: 'error',
        text: extractApiError(err, 'Model evaluation failed'),
      });
    } finally {
      setRunning(false);
    }
  };

  const primaryEval = evaluations[0] || null;
  const chartSeries = Array.isArray(primaryEval?.series_data) ? primaryEval.series_data : [];

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Model Evaluation</h1>
          <p className="page-subtitle">
            Out-of-sample error metrics (MAE, RMSE, Directional Accuracy) and actual vs. predicted comparison
          </p>
        </div>
        <form onSubmit={handleRunEvaluation} style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <select
            className="input-control"
            value={ticker}
            onChange={(e) => setTicker(e.target.value)}
            aria-label="Select ticker for evaluation"
          >
            {assets.length > 0 ? (
              assets.map((a) => (
                <option key={a.ticker} value={a.ticker}>
                  {a.ticker} — {a.company_name}
                </option>
              ))
            ) : (
              <>
                <option value="0700.HK">0700.HK — Tencent Holdings</option>
                <option value="9988.HK">9988.HK — Alibaba Group</option>
                <option value="3690.HK">3690.HK — Meituan</option>
                <option value="9618.HK">9618.HK — JD.com</option>
                <option value="1810.HK">1810.HK — Xiaomi Corporation</option>
              </>
            )}
          </select>
          <button type="submit" className="btn btn-primary" disabled={running}>
            {running ? 'Running Evaluation...' : 'Run Evaluation'}
          </button>
          <button type="button" className="btn btn-secondary" onClick={loadEvaluations}>
            Refresh
          </button>
        </form>
      </div>

      {actionMessage && (
        <div
          className={`alert-banner ${
            actionMessage.type === 'error' ? 'alert-error' : 'alert-info'
          }`}
        >
          {actionMessage.text}
        </div>
      )}

      <ErrorMessage message={error} onRetry={loadEvaluations} />

      {loading ? (
        <Loader message="Loading evaluation results..." />
      ) : evaluations.length === 0 ? (
        <div className="card empty-state">
          <h3>Evaluation Data Is Not Available Yet</h3>
          <p>
            Select an HKEX asset above and click <strong>Run Evaluation</strong> to compute
            out-of-sample MAE, RMSE, directional accuracy, and actual-vs-predicted chart series.
          </p>
        </div>
      ) : (
        <>
          <div className="kpi-grid">
            <div className="card kpi-card">
              <div className="kpi-label">Model Name</div>
              <div className="kpi-value" style={{ fontSize: '1.15rem' }}>
                {primaryEval.model_name}
              </div>
              <div className="kpi-meta">
                Ticker: {primaryEval.ticker} &middot;{' '}
                {primaryEval.is_out_of_sample ? 'Out-of-Sample' : 'In-Sample'}
              </div>
            </div>
            <div className="card kpi-card">
              <div className="kpi-label">MAE</div>
              <div className="kpi-value">{formatScore(primaryEval.mae, 4)}</div>
              <div className="kpi-meta">
                Baseline MAE: {formatScore(primaryEval.baseline_mae, 4)}
              </div>
            </div>
            <div className="card kpi-card">
              <div className="kpi-label">RMSE</div>
              <div className="kpi-value">{formatScore(primaryEval.rmse, 4)}</div>
              <div className="kpi-meta">
                MAPE: {formatScore(primaryEval.mape, 2)}% &middot; R²: {formatScore(primaryEval.r2, 4)}
              </div>
            </div>
            <div className="card kpi-card">
              <div className="kpi-label">Directional Accuracy</div>
              <div className="kpi-value text-positive">
                {formatPercent(
                  primaryEval.directional_accuracy !== null
                    ? Number(primaryEval.directional_accuracy) * 100
                    : null
                )}
              </div>
              <div className="kpi-meta">
                Period: {formatShortDate(primaryEval.evaluation_period_start)} –{' '}
                {formatShortDate(primaryEval.evaluation_period_end)}
              </div>
            </div>
          </div>

          <div className="card" style={{ marginBottom: 24 }}>
            <div className="card-header">
              <h2 className="card-title">Actual vs. Predicted Price</h2>
            </div>
            {chartSeries.length > 0 ? (
              <div className="chart-container">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={chartSeries}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis dataKey="date" />
                    <YAxis />
                    <Tooltip />
                    <Legend />
                    <Line
                      type="monotone"
                      dataKey="actual"
                      name="Actual Price"
                      stroke="#0f172a"
                      strokeWidth={2}
                    />
                    <Line
                      type="monotone"
                      dataKey="predicted"
                      name="Predicted Price"
                      stroke="#2563eb"
                      strokeWidth={2}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <div className="empty-state">
                <h3>No Series Data Attached</h3>
                <p>Summary metrics were recorded without per-step actual vs. predicted points.</p>
              </div>
            )}
          </div>

          <div className="card">
            <div className="card-header">
              <h2 className="card-title">All Evaluation Runs</h2>
            </div>
            <div className="table-wrapper">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Ticker</th>
                    <th>Model</th>
                    <th>Period</th>
                    <th>MAE</th>
                    <th>RMSE</th>
                    <th>Dir. Accuracy</th>
                    <th>Validation</th>
                  </tr>
                </thead>
                <tbody>
                  {evaluations.map((ev) => (
                    <tr key={ev.id}>
                      <td style={{ fontWeight: 600 }}>{ev.ticker}</td>
                      <td>{ev.model_name}</td>
                      <td>
                        {formatShortDate(ev.evaluation_period_start)} –{' '}
                        {formatShortDate(ev.evaluation_period_end)}
                      </td>
                      <td>{formatScore(ev.mae, 4)}</td>
                      <td>{formatScore(ev.rmse, 4)}</td>
                      <td>
                        {formatPercent(
                          ev.directional_accuracy !== null
                            ? Number(ev.directional_accuracy) * 100
                            : null
                        )}
                      </td>
                      <td>
                        <StatusBadge
                          label={ev.is_out_of_sample ? 'Out-of-Sample' : 'In-Sample'}
                          variant={ev.is_out_of_sample ? 'positive' : 'neutral'}
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
};

export default Evaluation;
