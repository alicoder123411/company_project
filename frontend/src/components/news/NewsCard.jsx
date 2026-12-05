import StatusBadge from '../common/StatusBadge.jsx';
import { formatDateTime } from '../../utils/formatDate.js';

const getSentimentVariant = (label) => {
  if (!label) return 'neutral';
  const lower = label.toLowerCase();
  if (lower === 'positive' || lower === 'bullish') return 'positive';
  if (lower === 'negative' || lower === 'bearish') return 'negative';
  return 'neutral';
};

const NewsCard = ({ article }) => {
  return (
    <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          <StatusBadge label={article.ticker} variant="neutral" />
          <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
            {article.source} &middot; {formatDateTime(article.published_at)}
          </span>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <StatusBadge
            label={article.sentiment_label || 'Neutral'}
            variant={getSentimentVariant(article.sentiment_label)}
          />
          {article.predicted_direction && (
            <StatusBadge
              label={`Pred: ${article.predicted_direction}`}
              variant={getSentimentVariant(article.predicted_direction)}
            />
          )}
        </div>
      </div>

      <h3 style={{ fontSize: '1rem', fontWeight: 600 }}>
        {article.url ? (
          <a href={article.url} target="_blank" rel="noreferrer" style={{ color: 'var(--text-primary)' }}>
            {article.title}
          </a>
        ) : (
          article.title
        )}
      </h3>

      {article.summary && (
        <p style={{ fontSize: '0.875rem', color: 'var(--text-secondary)' }}>{article.summary}</p>
      )}
    </div>
  );
};

export default NewsCard;
