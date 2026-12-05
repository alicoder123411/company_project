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

const AssetTable = ({ assets = [] }) => {
  if (assets.length === 0) {
    return (
      <div className="empty-state">
        <h3>No Matching Assets Found</h3>
        <p>Try clearing your search filter or verify that PostgreSQL has been seeded.</p>
      </div>
    );
  }

  return (
    <div className="table-wrapper">
      <table className="data-table">
        <thead>
          <tr>
            <th>Ticker</th>
            <th>Company Name</th>
            <th>Exchange</th>
            <th>Latest Price</th>
            <th>Sentiment Score</th>
            <th>Mentions</th>
            <th>Predicted Direction</th>
          </tr>
        </thead>
        <tbody>
          {assets.map((asset) => (
            <tr key={asset.ticker}>
              <td>
                <Link
                  to={`/assets/${encodeURIComponent(asset.ticker)}`}
                  style={{ color: 'var(--accent)', fontWeight: 600 }}
                >
                  {asset.ticker}
                </Link>
              </td>
              <td>{asset.company_name}</td>
              <td>{asset.exchange || 'HKEX'}</td>
              <td>{formatCurrency(asset.latest_price, asset.currency || 'HKD')}</td>
              <td>
                <span
                  className={
                    Number(asset.sentiment_score) > 0
                      ? 'text-positive'
                      : Number(asset.sentiment_score) < 0
                        ? 'text-negative'
                        : 'text-neutral'
                  }
                >
                  {formatScore(asset.sentiment_score)}
                </span>
              </td>
              <td>{formatInteger(asset.mention_count)}</td>
              <td>
                <StatusBadge
                  label={asset.predicted_direction || 'N/A'}
                  variant={getDirectionVariant(asset.predicted_direction)}
                />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};

export default AssetTable;
