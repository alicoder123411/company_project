import api from './api.js';

export const getSentiment = async () => {
  const response = await api.get('/sentiment');
  return response.data;
};

export const getSentimentByTicker = async (ticker) => {
  const response = await api.get(`/sentiment/${encodeURIComponent(ticker)}`);
  return response.data;
};

export const getSentimentHistory = async (ticker, params = {}) => {
  const response = await api.get(`/sentiment/${encodeURIComponent(ticker)}/history`, { params });
  return response.data;
};
