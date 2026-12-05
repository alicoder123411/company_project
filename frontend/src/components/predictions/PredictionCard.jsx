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

const PredictionCard = ({ prediction }) => {
  if (!prediction) return null;

  return (
    <div className="card">
      <div className="card-header">
        <div>
          <div style={{ fontWeight: 700, fontSize: '1.05rem' }}>{prediction.ticker}</div>
          <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
            Model: {prediction.model_name || 'Pending AI Metadata'}
          </div>
        </div>
        <StatusBadge
          label={prediction.predicted_direction || 'N/A'}
          variant={getDirectionVariant(prediction.predicted_direction)}
        />
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, fontSize: '0.875rem' }}>
        <div>
          <div style={{ color: 'var(--text-muted)' }}>Observed Price</div>
          <div style={{ fontWeight: 600 }}>{formatCurrency(prediction.current_price)}</div>
        </div>
        <div>
          <div style={{ color: 'var(--text-muted)' }}>Predicted Next-Period</div>
          <div style={{ fontWeight: 600, color: 'var(--accent)' }}>
            {formatCurrency(prediction.predicted_price)}
          </div>
        </div>
        <div>
          <div style={{ color: 'var(--text-muted)' }}>Predicted Change</div>
          <div
            className={
              Number(prediction.predicted_change_pct) > 0
                ? 'text-positive'
                : Number(prediction.predicted_change_pct) < 0
                  ? 'text-negative'
                  : 'text-neutral'
            }
          >
            {formatPercent(prediction.predicted_change_pct)}
          </div>
        </div>
        <div>
          <div style={{ color: 'var(--text-muted)' }}>Timestamp</div>
          <div>{formatDateTime(prediction.predicted_at)}</div>
        </div>
      </div>
    </div>
  );
};

export default PredictionCard;
