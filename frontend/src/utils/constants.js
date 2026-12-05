export const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api';

export const APP_NAME = 'HengSeng Sentiment Agent';

export const NAV_ITEMS = [
  { path: '/', label: 'Dashboard' },
  { path: '/assets', label: 'Assets' },
  { path: '/sentiment', label: 'Sentiment Analysis' },
  { path: '/predictions', label: 'Predictions' },
  { path: '/news', label: 'News' },
  { path: '/evaluation', label: 'Evaluation' },
];

export const SENTIMENT_COLORS = {
  positive: '#16a34a',
  negative: '#dc2626',
  neutral: '#64748b',
};
