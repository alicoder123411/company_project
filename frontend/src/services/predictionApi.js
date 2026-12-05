import api from './api.js';

export const getPredictions = async (params = {}) => {
  const response = await api.get('/predictions', { params });
  return response.data;
};

export const getPredictionsByTicker = async (ticker, params = {}) => {
  const response = await api.get(`/predictions/${encodeURIComponent(ticker)}`, { params });
  return response.data;
};

export const runPrediction = async (payload) => {
  const response = await api.post('/predictions/run', payload);
  return response.data;
};
