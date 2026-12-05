import axios from 'axios';
import { API_BASE_URL } from '../utils/constants.js';

const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 60000,
  headers: {
    'Content-Type': 'application/json',
  },
});

export const extractApiError = (error, fallback = 'Unable to connect to backend API') => {
  if (error.response?.data?.message) {
    return error.response.data.message;
  }
  if (error.code === 'ERR_NETWORK' || !error.response) {
    return `Backend server is unreachable at ${API_BASE_URL}. Ensure the Node.js backend is running.`;
  }
  return error.message || fallback;
};

export const fetchHealth = async () => {
  const response = await api.get('/health');
  return response.data;
};

export default api;
