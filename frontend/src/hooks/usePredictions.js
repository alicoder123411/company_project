import { useState, useEffect, useCallback } from 'react';
import { getPredictions, runPrediction } from '../services/predictionApi.js';
import { extractApiError } from '../services/api.js';

export const usePredictions = () => {
  const [predictions, setPredictions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [running, setRunning] = useState(false);
  const [error, setError] = useState(null);
  const [actionMessage, setActionMessage] = useState(null);

  const loadPredictions = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await getPredictions();
      setPredictions(response.data || []);
    } catch (err) {
      setError(extractApiError(err, 'Failed to load predictions'));
    } finally {
      setLoading(false);
    }
  }, []);

  const triggerPrediction = async (ticker, horizon = 'next_period') => {
    setRunning(true);
    setActionMessage(null);
    try {
      const response = await runPrediction({ ticker, horizon });
      setActionMessage({ type: 'success', text: response.message });
      await loadPredictions();
    } catch (err) {
      setActionMessage({
        type: 'error',
        text: extractApiError(err, 'Prediction could not be executed'),
      });
    } finally {
      setRunning(false);
    }
  };

  useEffect(() => {
    loadPredictions();
  }, [loadPredictions]);

  return {
    predictions,
    loading,
    running,
    error,
    actionMessage,
    reload: loadPredictions,
    triggerPrediction,
  };
};

export default usePredictions;
