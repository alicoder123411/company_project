import { useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
import StatusBadge from '../common/StatusBadge.jsx';
import { formatCurrency, formatInteger, formatScore } from '../../utils/formatNumber.js';

const getDirectionVariant = (dir) => {
  if (!dir) return 'neutral';
  const upper = dir.toUpperCase();
  if (upper === 'UP' || upper === 'BULLISH' || upper === 'POSITIVE') return 'positive';
  if (upper === 'DOWN' || upper === 'BEARISH' || upper === 'NEGATIVE') return 'negative';
  return 'neutral';
};

const AssetRankingTable = ({ assets = [] }) => {
  const [sortBy, setSortBy] = useState('sentiment_score');
  const [sortOrder, setSortOrder] = useState('desc');

  const sortedAssets = useMemo(() => {
    const copy = [...assets];
    copy.sort((a, b) => {
      let cmp = 0;
      if (sortBy === 'mention_count') {
        cmp = Number(a.mention_count || 0) - Number(b.mention_count || 0);
      } else if (sortBy === 'sentiment_score') {
        cmp = Number(a.sentiment_score ?? -999) - Number(b.sentiment_score ?? -999);
      } else if (sortBy === 'predicted_direction') {
        cmp = String(a.predicted_direction || '').localeCompare(
          String(b.predicted_direction || '')
        );
      } else {
        cmp = String(a.ticker || '').localeCompare(String(b.ticker || ''));
      }
      return sortOrder === 'asc' ? cmp : -cmp;
    });
    return copy;
  }, [assets, sortBy, sortOrder]);

  if (assets.length === 0) {
    return (
      <div className="empty-state">
        <h3>No Asset Rankings Available</h3>
        <p>
          Configure PostgreSQL and run the seed/ingestion pipeline to populate asset rankings.
        </p>
      </div>
    );
  }

  return (
    <div>
      <div className="toolbar" style={{ justifyContent: 'flex-end', marginBottom: 12 }}>
        <select
          className="input-control"
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value)}
          aria-label="Sort rankings by"
        >
          <option value="sentiment_score">Sort by: Sentiment Score</option>
          <option value="mention_count">Sort by: Social &amp; News Mentions</option>
          <option value="predicted_direction">Sort by: Direction</option>
          <option value="ticker">Sort by: Ticker</option>
        </select>
        <button
          type="button"
          className="btn btn-secondary"
          onClick={() => setSortOrder((prev) => (prev === 'desc' ? 'asc' : 'desc'))}
        >
          {sortOrder === 'desc' ? 'Descending' : 'Ascending'}
        </button>
      </div>

      <div className="table-wrapper">
        <table className="data-table">
          <thead>
            <tr>
              <th>Ticker</th>
              <th>Company</th>
              <th>Latest Price</th>
              <th>Sentiment Score</th>
              <th>Sentiment Label</th>
              <th>Mentions</th>
              <th>Predicted Direction</th>
            </tr>
          </thead>
          <tbody>
            {sortedAssets.map((asset) => (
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
                <td>
                  <StatusBadge
                    label={asset.sentiment_label || 'N/A'}
                    variant={getDirectionVariant(asset.sentiment_label)}
                  />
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
    </div>
  );
};

export default AssetRankingTable;
