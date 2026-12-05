import api from './api.js';

export const getDashboardSummary = async () => {
  const response = await api.get('/dashboard/summary');
  return response.data;
};

export const getDashboardRankings = async () => {
  const response = await api.get('/dashboard/rankings');
  return response.data;
};

export const getDashboardCharts = async () => {
  const response = await api.get('/dashboard/charts');
  return response.data;
};
