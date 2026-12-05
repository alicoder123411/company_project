import { useState, useEffect, useCallback } from 'react';
import { getNews, getNewsByTicker } from '../services/newsApi.js';
import { runIngestion } from '../services/ingestionApi.js';
import { extractApiError } from '../services/api.js';
import NewsList from '../components/news/NewsList.jsx';
import Loader from '../components/common/Loader.jsx';
import ErrorMessage from '../components/common/ErrorMessage.jsx';

const News = () => {
  const [articles, setArticles] = useState([]);
  const [tickerFilter, setTickerFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [syncMessage, setSyncMessage] = useState(null);
  const [error, setError] = useState(null);

  const loadNews = useCallback(async (ticker = tickerFilter) => {
    setLoading(true);
    setError(null);
    try {
      const response = ticker.trim()
        ? await getNewsByTicker(ticker.trim())
        : await getNews();
      setArticles(response.data || []);
    } catch (err) {
      setError(extractApiError(err, 'Failed to load financial news'));
    } finally {
      setLoading(false);
    }
  }, [tickerFilter]);

  useEffect(() => {
    loadNews(tickerFilter);
  }, [loadNews, tickerFilter]);

  const handleSync = async () => {
    setSyncing(true);
    setSyncMessage(null);
    try {
      const res = await runIngestion(tickerFilter ? { ticker: tickerFilter } : {});
      setSyncMessage({ type: 'info', text: res.message || 'News ingestion completed.' });
      await loadNews(tickerFilter);
    } catch (err) {
      setSyncMessage({
        type: 'error',
        text: extractApiError(err, 'Failed to ingest financial news'),
      });
    } finally {
      setSyncing(false);
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Financial News &amp; Sentiment</h1>
          <p className="page-subtitle">
            News articles linked to tracked HKEX tickers with sentiment classification
          </p>
        </div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
          <select
            className="input-control"
            value={tickerFilter}
            onChange={(e) => setTickerFilter(e.target.value)}
            aria-label="Filter news by ticker"
          >
            <option value="">All Tracked Tickers</option>
            <option value="0700.HK">0700.HK — Tencent Holdings</option>
            <option value="9988.HK">9988.HK — Alibaba Group</option>
            <option value="3690.HK">3690.HK — Meituan</option>
            <option value="9618.HK">9618.HK — JD.com</option>
            <option value="1810.HK">1810.HK — Xiaomi Corporation</option>
          </select>
          <button
            type="button"
            className="btn btn-primary"
            onClick={handleSync}
            disabled={syncing}
          >
            {syncing ? 'Syncing News...' : 'Sync News & Sentiment'}
          </button>
        </div>
      </div>

      {syncMessage && (
        <div className={`alert-banner ${syncMessage.type === 'error' ? 'alert-error' : 'alert-info'}`}>
          {syncMessage.text}
        </div>
      )}

      <ErrorMessage message={error} onRetry={() => loadNews(tickerFilter)} />

      <div className="card">
        {loading ? (
          <Loader message="Loading news articles..." />
        ) : (
          <NewsList articles={articles} />
        )}
      </div>
    </div>
  );
};

export default News;
