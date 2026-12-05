import api from './api.js';

export const getAssets = async (params = {}) => {
  const response = await api.get('/assets', { params });
  return response.data;
};

export const getAssetByTicker = async (ticker) => {
  const response = await api.get(`/assets/${encodeURIComponent(ticker)}`);
  return response.data;
};
