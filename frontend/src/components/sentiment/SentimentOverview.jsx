import SummaryCard from '../dashboard/SummaryCard.jsx';
import { formatInteger, formatScore } from '../../utils/formatNumber.js';

const SentimentOverview = ({ summary }) => {
  const safe = summary || {
    positiveCount: 0,
    negativeCount: 0,
    neutralCount: 0,
    totalMentions: 0,
    averageScore: null,
  };

  return (
    <div className="kpi-grid">
      <SummaryCard
        title="Positive Signals"
        value={formatInteger(safe.positiveCount)}
        subtitle="Bullish social & news mentions"
        valueClassName="text-positive"
      />
      <SummaryCard
        title="Negative Signals"
        value={formatInteger(safe.negativeCount)}
        subtitle="Bearish social & news mentions"
        valueClassName="text-negative"
      />
      <SummaryCard
        title="Neutral Signals"
        value={formatInteger(safe.neutralCount)}
        subtitle="Balanced or informational"
        valueClassName="text-neutral"
      />
      <SummaryCard
        title="Average Score"
        value={formatScore(safe.averageScore)}
        subtitle={`Across ${formatInteger(safe.totalMentions)} total mentions`}
      />
    </div>
  );
};

export default SentimentOverview;
