import api from './api.js';

export const getNews = async (params = {}) => {
  const response = await api.get('/news', { params });
  return response.data;
};

export const getNewsByTicker = async (ticker, params = {}) => {
  const response = await api.get(`/news/${encodeURIComponent(ticker)}`, { params });
  return response.data;
};
