import StatusBadge from '../common/StatusBadge.jsx';
import { formatInteger, formatScore } from '../../utils/formatNumber.js';
import { formatDateTime } from '../../utils/formatDate.js';

const SentimentBreakdown = ({ records = [] }) => {
  if (records.length === 0) {
    return (
      <div className="empty-state">
        <h3>No Sentiment Breakdown Available</h3>
        <p>Run social and news ingestion through the AI service to populate sentiment records.</p>
      </div>
    );
  }

  return (
    <div className="table-wrapper">
      <table className="data-table">
        <thead>
          <tr>
            <th>Ticker</th>
            <th>Source Type</th>
            <th>Score</th>
            <th>Label</th>
            <th>Positive</th>
            <th>Neutral</th>
            <th>Negative</th>
            <th>Mentions</th>
            <th>Recorded At</th>
          </tr>
        </thead>
        <tbody>
          {records.map((row) => {
            const label = (row.sentiment_label || 'neutral').toLowerCase();
            const variant =
              label === 'positive' ? 'positive' : label === 'negative' ? 'negative' : 'neutral';

            return (
              <tr key={`${row.ticker}-${row.id}`}>
                <td style={{ fontWeight: 600 }}>{row.ticker}</td>
                <td>{row.source_type || 'combined'}</td>
                <td>{formatScore(row.sentiment_score)}</td>
                <td>
                  <StatusBadge label={row.sentiment_label || 'N/A'} variant={variant} />
                </td>
                <td className="text-positive">{formatInteger(row.positive_count)}</td>
                <td className="text-neutral">{formatInteger(row.neutral_count)}</td>
                <td className="text-negative">{formatInteger(row.negative_count)}</td>
                <td>{formatInteger(row.mention_count)}</td>
                <td>{formatDateTime(row.recorded_at)}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
};

export default SentimentBreakdown;
