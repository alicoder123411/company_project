import { useState } from 'react';
import usePredictions from '../hooks/usePredictions.js';
import useAssets from '../hooks/useAssets.js';
import PredictionTable from '../components/predictions/PredictionTable.jsx';
import Loader from '../components/common/Loader.jsx';
import ErrorMessage from '../components/common/ErrorMessage.jsx';

const Predictions = () => {
  const { predictions, loading, running, error, actionMessage, reload, triggerPrediction } =
    usePredictions();
  const { assets } = useAssets();
  const [ticker, setTicker] = useState('0700.HK');

  const handleRun = (e) => {
    e.preventDefault();
    if (ticker.trim()) {
      triggerPrediction(ticker.trim());
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Price Predictions</h1>
          <p className="page-subtitle">
            Observed market prices vs. AI-generated next-period forecasts (clearly separated)
          </p>
        </div>

        <form onSubmit={handleRun} style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <select
            className="input-control"
            value={ticker}
            onChange={(e) => setTicker(e.target.value)}
            aria-label="Select asset ticker"
          >
            {assets.length > 0 ? (
              assets.map((a) => (
                <option key={a.ticker} value={a.ticker}>
                  {a.ticker} — {a.company_name}
                </option>
              ))
            ) : (
              <>
                <option value="0700.HK">0700.HK — Tencent Holdings</option>
                <option value="9988.HK">9988.HK — Alibaba Group</option>
                <option value="3690.HK">3690.HK — Meituan</option>
                <option value="9618.HK">9618.HK — JD.com</option>
                <option value="1810.HK">1810.HK — Xiaomi Corporation</option>
              </>
            )}
          </select>
          <button type="submit" className="btn btn-primary" disabled={running}>
            {running ? 'Running AI Prediction...' : 'Run Prediction'}
          </button>
        </form>
      </div>

      {actionMessage && (
        <div
          className={`alert-banner ${
            actionMessage.type === 'error' ? 'alert-error' : 'alert-info'
          }`}
        >
          {actionMessage.text}
        </div>
      )}

      <ErrorMessage message={error} onRetry={reload} />

      <div className="card">
        {loading ? (
          <Loader message="Loading predictions..." />
        ) : (
          <PredictionTable predictions={predictions} />
        )}
      </div>
    </div>
  );
};

export default Predictions;
