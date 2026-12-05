import { Link } from 'react-router-dom';
import StatusBadge from '../common/StatusBadge.jsx';
import { formatCurrency, formatInteger, formatScore } from '../../utils/formatNumber.js';

const getDirectionVariant = (dir) => {
  if (!dir) return 'neutral';
  const upper = dir.toUpperCase();
  if (upper === 'UP' || upper === 'BULLISH') return 'positive';
  if (upper === 'DOWN' || upper === 'BEARISH') return 'negative';
  return 'neutral';
};

const AssetCard = ({ asset }) => {
  return (
    <div className="card">
      <div className="card-header" style={{ marginBottom: 10 }}>
        <div>
          <Link
            to={`/assets/${encodeURIComponent(asset.ticker)}`}
            style={{ fontWeight: 700, fontSize: '1.05rem', color: 'var(--accent)' }}
          >
            {asset.ticker}
          </Link>
          <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
            {asset.company_name}
          </div>
        </div>
        <StatusBadge label={asset.exchange || 'HKEX'} variant="neutral" />
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, fontSize: '0.85rem' }}>
        <div>
          <div style={{ color: 'var(--text-muted)' }}>Latest Price</div>
          <div style={{ fontWeight: 600 }}>
            {formatCurrency(asset.latest_price, asset.currency || 'HKD')}
          </div>
        </div>
        <div>
          <div style={{ color: 'var(--text-muted)' }}>Sentiment</div>
          <div
            className={
              Number(asset.sentiment_score) > 0
                ? 'text-positive'
                : Number(asset.sentiment_score) < 0
                  ? 'text-negative'
                  : 'text-neutral'
            }
          >
            {formatScore(asset.sentiment_score)}
          </div>
        </div>
        <div>
          <div style={{ color: 'var(--text-muted)' }}>Mentions</div>
          <div style={{ fontWeight: 600 }}>{formatInteger(asset.mention_count)}</div>
        </div>
        <div>
          <div style={{ color: 'var(--text-muted)' }}>Predicted</div>
          <StatusBadge
            label={asset.predicted_direction || 'N/A'}
            variant={getDirectionVariant(asset.predicted_direction)}
          />
        </div>
      </div>
    </div>
  );
};

export default AssetCard;
