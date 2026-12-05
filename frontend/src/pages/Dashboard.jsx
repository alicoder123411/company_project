import { useState, useEffect, useCallback } from 'react';
import { BarChart3, MessageCircle, Activity, Sparkles } from 'lucide-react';
import {
  getDashboardSummary,
  getDashboardRankings,
  getDashboardCharts,
} from '../services/dashboardApi.js';
import { extractApiError } from '../services/api.js';
import SummaryCard from '../components/dashboard/SummaryCard.jsx';
import AssetRankingTable from '../components/dashboard/AssetRankingTable.jsx';
import SentimentChart from '../components/dashboard/SentimentChart.jsx';
import PriceChart from '../components/dashboard/PriceChart.jsx';
import DirectionChart from '../components/dashboard/DirectionChart.jsx';
import NewsList from '../components/news/NewsList.jsx';
import Loader from '../components/common/Loader.jsx';
import ErrorMessage from '../components/common/ErrorMessage.jsx';
import { formatInteger, formatScore } from '../utils/formatNumber.js';

const Dashboard = () => {
  const [summary, setSummary] = useState(null);
  const [rankings, setRankings] = useState(null);
  const [charts, setCharts] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [sumRes, rankRes, chartRes] = await Promise.all([
        getDashboardSummary(),
        getDashboardRankings(),
        getDashboardCharts(),
      ]);
      setSummary(sumRes.data);
      setRankings(rankRes.data);
      setCharts(chartRes.data);
    } catch (err) {
      setError(extractApiError(err, 'Failed to load dashboard data'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  if (loading) {
    return <Loader message="Loading market sentiment dashboard..." />;
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Executive Dashboard</h1>
          <p className="page-subtitle">
            HKEX sentiment aggregation, market price monitoring, and AI prediction overview
          </p>
        </div>
        <button type="button" className="btn btn-secondary" onClick={loadDashboard}>
          Refresh Data
        </button>
      </div>

      <ErrorMessage message={error} onRetry={loadDashboard} />

      <div className="kpi-grid">
        <SummaryCard
          title="Tracked Assets"
          value={formatInteger(summary?.totalTrackedAssets)}
          subtitle="HKEX equities monitored"
          icon={BarChart3}
        />
        <SummaryCard
          title="Social Mentions"
          value={formatInteger(summary?.totalSocialMentions)}
          subtitle="Aggregated social volume"
          icon={MessageCircle}
        />
        <SummaryCard
          title="Overall Sentiment"
          value={formatScore(summary?.overallSentiment)}
          subtitle="Mean composite score"
          icon={Activity}
          valueClassName={
            Number(summary?.overallSentiment) > 0
              ? 'text-positive'
              : Number(summary?.overallSentiment) < 0
                ? 'text-negative'
                : 'text-neutral'
          }
        />
        <SummaryCard
          title="Predictions"
          value={formatInteger(summary?.totalPredictions)}
          subtitle="Stored model forecasts"
          icon={Sparkles}
        />
      </div>

      <div className="charts-grid">
        <div className="card">
          <div className="card-header">
            <h2 className="card-title">Sentiment Distribution</h2>
          </div>
          <SentimentChart data={charts?.sentimentDistribution || []} />
        </div>

        <div className="card">
          <div className="card-header">
            <h2 className="card-title">Price Trend Comparison</h2>
          </div>
          <PriceChart data={charts?.priceTrend || []} />
        </div>
      </div>

      <div className="two-col-grid">
        <div className="card">
          <div className="card-header">
            <h2 className="card-title">Predicted Direction Breakdown</h2>
          </div>
          <DirectionChart data={charts?.directionBreakdown || []} />
        </div>

        <div className="card">
          <div className="card-header">
            <h2 className="card-title">Top Positive &amp; Negative Assets</h2>
          </div>
          {rankings?.topPositive?.length || rankings?.topNegative?.length ? (
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
              <div>
                <h3 style={{ fontSize: '0.85rem', color: 'var(--positive)', marginBottom: 8 }}>
                  Top Positive
                </h3>
                {(rankings.topPositive || []).map((a) => (
                  <div
                    key={`pos-${a.ticker}`}
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      padding: '6px 0',
                      borderBottom: '1px solid var(--border-color)',
                      fontSize: '0.85rem',
                    }}
                  >
                    <span>{a.ticker}</span>
                    <span className="text-positive">{formatScore(a.sentiment_score)}</span>
                  </div>
                ))}
              </div>
              <div>
                <h3 style={{ fontSize: '0.85rem', color: 'var(--negative)', marginBottom: 8 }}>
                  Top Negative
                </h3>
                {(rankings.topNegative || []).map((a) => (
                  <div
                    key={`neg-${a.ticker}`}
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      padding: '6px 0',
                      borderBottom: '1px solid var(--border-color)',
                      fontSize: '0.85rem',
                    }}
                  >
                    <span>{a.ticker}</span>
                    <span className="text-negative">{formatScore(a.sentiment_score)}</span>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="empty-state">
              <h3>No Ranked Assets Yet</h3>
              <p>Rankings appear once sentiment scores are recorded for tracked assets.</p>
            </div>
          )}
        </div>
      </div>

      <div className="card" style={{ marginBottom: 24 }}>
        <div className="card-header">
          <h2 className="card-title">Asset Ranking Table</h2>
        </div>
        <AssetRankingTable assets={rankings?.allRanked || []} />
      </div>

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Latest News</h2>
        </div>
        <NewsList articles={summary?.latestNews || []} />
      </div>
    </div>
  );
};

export default Dashboard;
