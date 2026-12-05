import api from './api.js';

export const getEvaluations = async () => {
  const response = await api.get('/evaluation');
  return response.data;
};

export const getEvaluationByTicker = async (ticker) => {
  const response = await api.get(`/evaluation/${encodeURIComponent(ticker)}`);
  return response.data;
};

export const runEvaluation = async (ticker) => {
  const response = await api.post('/evaluation/run', { ticker });
  return response.data;
};
