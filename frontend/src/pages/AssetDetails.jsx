import { useState, useEffect, useCallback } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';
import { ArrowLeft } from 'lucide-react';
import { getAssetByTicker } from '../services/assetApi.js';
import { extractApiError } from '../services/api.js';
import Loader from '../components/common/Loader.jsx';
import ErrorMessage from '../components/common/ErrorMessage.jsx';
import StatusBadge from '../components/common/StatusBadge.jsx';
import PredictionCard from '../components/predictions/PredictionCard.jsx';
import NewsList from '../components/news/NewsList.jsx';
import { formatCurrency, formatInteger, formatScore } from '../utils/formatNumber.js';
import { formatShortDate } from '../utils/formatDate.js';

const AssetDetails = () => {
  const { ticker } = useParams();
  const [details, setDetails] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const loadDetails = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await getAssetByTicker(ticker);
      setDetails(response.data);
    } catch (err) {
      setError(extractApiError(err, `Failed to load details for ${ticker}`));
    } finally {
      setLoading(false);
    }
  }, [ticker]);

  useEffect(() => {
    loadDetails();
  }, [loadDetails]);

  if (loading) return <Loader message={`Loading details for ${ticker}...`} />;

  const asset = details?.asset;
  const latestSentiment = details?.latestSentiment;
  const latestPrediction = details?.latestPrediction;
  const engagement = details?.engagement || {};

  const chartData = (details?.sentimentHistory || []).map((point) => ({
    date: formatShortDate(point.recorded_at),
    score: Number(point.sentiment_score),
    mentions: Number(point.mention_count),
  }));

  return (
    <div>
      <div className="page-header">
        <div>
          <Link
            to="/assets"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              fontSize: '0.85rem',
              color: 'var(--accent)',
              marginBottom: 8,
            }}
          >
            <ArrowLeft size={14} /> Back to Assets
          </Link>
          <h1 className="page-title">
            {asset ? `${asset.ticker} — ${asset.company_name}` : ticker}
          </h1>
          <p className="page-subtitle">
            {asset?.exchange || 'HKEX'} &middot; {asset?.sector || 'Equity'}
          </p>
        </div>
        {asset && <StatusBadge label={asset.exchange || 'HKEX'} variant="neutral" />}
      </div>

      <ErrorMessage message={error} onRetry={loadDetails} />

      {asset && (
        <>
          <div className="kpi-grid">
            <div className="card kpi-card">
              <div className="kpi-label">Latest Observed Price</div>
              <div className="kpi-value">
                {formatCurrency(asset.latest_price, asset.currency || 'HKD')}
              </div>
              <div className="kpi-meta">Actual market observation</div>
            </div>
            <div className="card kpi-card">
              <div className="kpi-label">Latest Sentiment</div>
              <div className="kpi-value">{formatScore(latestSentiment?.sentiment_score)}</div>
              <div className="kpi-meta">
                Label: {latestSentiment?.sentiment_label || 'Unavailable'}
              </div>
            </div>
            <div className="card kpi-card">
              <div className="kpi-label">Total Mentions</div>
              <div className="kpi-value">{formatInteger(latestSentiment?.mention_count)}</div>
              <div className="kpi-meta">
                Posts: {formatInteger(engagement.total_posts)} | Likes:{' '}
                {formatInteger(engagement.total_likes)}
              </div>
            </div>
            <div className="card kpi-card">
              <div className="kpi-label">Support / Resistance</div>
              <div className="kpi-value" style={{ fontSize: '1.15rem' }}>
                {latestPrediction?.support_level || latestPrediction?.resistance_level
                  ? `${formatCurrency(latestPrediction.support_level)} / ${formatCurrency(
                      latestPrediction.resistance_level
                    )}`
                  : 'N/A'}
              </div>
              <div className="kpi-meta">Provided by AI service when available</div>
            </div>
          </div>

          <div className="two-col-grid">
            <div className="card">
              <div className="card-header">
                <h2 className="card-title">Sentiment History Trend</h2>
              </div>
              {chartData.length > 0 ? (
                <div className="chart-container">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={chartData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                      <XAxis dataKey="date" />
                      <YAxis domain={[-1, 1]} />
                      <Tooltip />
                      <Line
                        type="monotone"
                        dataKey="score"
                        name="Sentiment Score"
                        stroke="#2563eb"
                        strokeWidth={2}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <div className="empty-state">
                  <h3>No Historical Sentiment Data</h3>
                  <p>Historical sentiment points will render once records are ingested.</p>
                </div>
              )}
            </div>

            <div>
              {latestPrediction ? (
                <PredictionCard prediction={latestPrediction} />
              ) : (
                <div className="card empty-state">
                  <h3>No Prediction Available</h3>
                  <p>No forecast has been recorded for {asset.ticker} yet.</p>
                </div>
              )}
            </div>
          </div>

          <div className="card">
            <div className="card-header">
              <h2 className="card-title">Recent Asset News</h2>
            </div>
            <NewsList articles={details?.recentNews || []} />
          </div>
        </>
      )}
    </div>
  );
};

export default AssetDetails;
