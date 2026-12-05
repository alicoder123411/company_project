import StatusBadge from '../common/StatusBadge.jsx';
import { formatCurrency, formatPercent } from '../../utils/formatNumber.js';
import { formatDateTime } from '../../utils/formatDate.js';

const getDirectionVariant = (dir) => {
  if (!dir) return 'neutral';
  const upper = dir.toUpperCase();
  if (upper === 'UP' || upper === 'BULLISH') return 'positive';
  if (upper === 'DOWN' || upper === 'BEARISH') return 'negative';
  return 'neutral';
};

const PredictionTable = ({ predictions = [] }) => {
  if (predictions.length === 0) {
    return (
      <div className="empty-state">
        <h3>No Predictions Recorded Yet</h3>
        <p>
          Trigger a prediction using the Python FastAPI AI service once its prediction endpoint
          is active.
        </p>
      </div>
    );
  }

  return (
    <div className="table-wrapper">
      <table className="data-table">
        <thead>
          <tr>
            <th>Ticker</th>
            <th>Observed Current Price</th>
            <th>Predicted Next Price</th>
            <th>Predicted Direction</th>
            <th>Predicted % Change</th>
            <th>Model</th>
            <th>Predicted At</th>
          </tr>
        </thead>
        <tbody>
          {predictions.map((p) => (
            <tr key={p.id}>
              <td style={{ fontWeight: 600 }}>{p.ticker}</td>
              <td>{formatCurrency(p.current_price)}</td>
              <td style={{ fontWeight: 600, color: 'var(--accent)' }}>
                {formatCurrency(p.predicted_price)}
              </td>
              <td>
                <StatusBadge
                  label={p.predicted_direction || 'N/A'}
                  variant={getDirectionVariant(p.predicted_direction)}
                />
              </td>
              <td>
                <span
                  className={
                    Number(p.predicted_change_pct) > 0
                      ? 'text-positive'
                      : Number(p.predicted_change_pct) < 0
                        ? 'text-negative'
                        : 'text-neutral'
                  }
                >
                  {formatPercent(p.predicted_change_pct)}
                </span>
              </td>
              <td>{p.model_name || 'N/A'}</td>
              <td>{formatDateTime(p.predicted_at)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};

export default PredictionTable;
