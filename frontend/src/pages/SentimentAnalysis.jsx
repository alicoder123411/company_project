import { useState } from 'react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';
import useSentiment from '../hooks/useSentiment.js';
import { runIngestion } from '../services/ingestionApi.js';
import { extractApiError } from '../services/api.js';
import SentimentOverview from '../components/sentiment/SentimentOverview.jsx';
import SentimentBreakdown from '../components/sentiment/SentimentBreakdown.jsx';
import Loader from '../components/common/Loader.jsx';
import ErrorMessage from '../components/common/ErrorMessage.jsx';
import { formatShortDate } from '../utils/formatDate.js';

const SentimentAnalysis = () => {
  const [selectedTicker, setSelectedTicker] = useState('');
  const [syncing, setSyncing] = useState(false);
  const [syncMessage, setSyncMessage] = useState(null);
  const { sentimentData, history, loading, error, reload } = useSentiment(selectedTicker);

  const records = sentimentData?.records || [];
  const chartData = history.map((item) => ({
    date: formatShortDate(item.recorded_at),
    score: Number(item.sentiment_score),
  }));

  const handleSync = async () => {
    setSyncing(true);
    setSyncMessage(null);
    try {
      const res = await runIngestion(selectedTicker ? { ticker: selectedTicker } : {});
      setSyncMessage({ type: 'info', text: res.message || 'News & sentiment synced.' });
      await reload(selectedTicker);
    } catch (err) {
      setSyncMessage({
        type: 'error',
        text: extractApiError(err, 'Failed to sync news and sentiment'),
      });
    } finally {
      setSyncing(false);
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Sentiment Analysis</h1>
          <p className="page-subtitle">
            Social media and financial news sentiment distribution across tracked HKEX assets
          </p>
        </div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
          {records.length > 0 && (
            <select
              className="input-control"
              value={selectedTicker}
              onChange={(e) => setSelectedTicker(e.target.value)}
              aria-label="Select ticker for sentiment history"
            >
              <option value="">Default Asset</option>
              {records.map((r) => (
                <option key={r.ticker} value={r.ticker}>
                  {r.ticker} {r.company_name ? `— ${r.company_name}` : ''}
                </option>
              ))}
            </select>
          )}
          <button
            type="button"
            className="btn btn-primary"
            onClick={handleSync}
            disabled={syncing}
          >
            {syncing ? 'Syncing News & FinBERT...' : 'Sync News & Sentiment'}
          </button>
        </div>
      </div>

      {syncMessage && (
        <div className={`alert-banner ${syncMessage.type === 'error' ? 'alert-error' : 'alert-info'}`}>
          {syncMessage.text}
        </div>
      )}

      <ErrorMessage message={error} onRetry={() => reload(selectedTicker)} />

      {loading ? (
        <Loader message="Loading sentiment analytics..." />
      ) : (
        <>
          <SentimentOverview summary={sentimentData?.summary} />

          <div className="card" style={{ marginBottom: 24 }}>
            <div className="card-header">
              <h2 className="card-title">Sentiment Trend</h2>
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
                      stroke="#16a34a"
                      strokeWidth={2}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <div className="empty-state">
                <h3>No Sentiment Trend Data</h3>
                <p>Trend points will appear once historical sentiment records exist.</p>
              </div>
            )}
          </div>

          <div className="card">
            <div className="card-header">
              <h2 className="card-title">Source Breakdown</h2>
            </div>
            <SentimentBreakdown records={records} />
          </div>
        </>
      )}
    </div>
  );
};

export default SentimentAnalysis;
