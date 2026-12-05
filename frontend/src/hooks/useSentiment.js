import { useState, useEffect, useCallback } from 'react';
import { getSentiment, getSentimentHistory } from '../services/sentimentApi.js';
import { extractApiError } from '../services/api.js';

export const useSentiment = (selectedTicker = '') => {
  const [sentimentData, setSentimentData] = useState(null);
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const loadSentiment = useCallback(async (ticker = selectedTicker) => {
    setLoading(true);
    setError(null);
    try {
      const response = await getSentiment();
      setSentimentData(response.data || null);

      const targetTicker =
        ticker || response.data?.records?.[0]?.ticker || '';

      if (targetTicker) {
        const histRes = await getSentimentHistory(targetTicker);
        setHistory(histRes.data || []);
      } else {
        setHistory([]);
      }
    } catch (err) {
      setError(extractApiError(err, 'Failed to load sentiment data'));
    } finally {
      setLoading(false);
    }
  }, [selectedTicker]);

  useEffect(() => {
    loadSentiment(selectedTicker);
  }, [loadSentiment, selectedTicker]);

  return { sentimentData, history, loading, error, reload: loadSentiment };
};

export default useSentiment;
