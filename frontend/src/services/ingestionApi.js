import api from './api.js';

export const runIngestion = async (payload = {}) => {
  const response = await api.post('/ingestion/run', payload);
  return response.data;
};

export const getIngestionStatus = async () => {
  const response = await api.get('/ingestion/status');
  return response.data;
};
