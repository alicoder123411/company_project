import axios from 'axios';
import env from '../config/env.js';
import logger from '../utils/logger.js';

export const AI_ENDPOINTS = {
  health: process.env.AI_ENDPOINT_HEALTH || '/api/v1/health',
  assets: process.env.AI_ENDPOINT_ASSETS || '/api/v1/assets',
  ingestionRun: process.env.AI_ENDPOINT_INGESTION_RUN || '/api/v1/ingestion/run',
  ingestSocial: process.env.AI_ENDPOINT_INGEST_SOCIAL || '/api/v1/ingestion/social',
  ingestNews: process.env.AI_ENDPOINT_INGEST_NEWS || '/api/v1/ingestion/news',
  ingestionStatus: process.env.AI_ENDPOINT_INGESTION_STATUS || '/api/v1/ingestion/status',
  sentimentAnalyze: process.env.AI_ENDPOINT_SENTIMENT_ANALYZE || '/api/v1/sentiment/analyze',
  sentimentAggregate: process.env.AI_ENDPOINT_SENTIMENT_AGGREGATE || '/api/v1/sentiment/aggregate',
  featuresBuild: process.env.AI_ENDPOINT_FEATURES_BUILD || '/api/v1/features/build',
  predictPrice: process.env.AI_ENDPOINT_PREDICT_PRICE || '/api/v1/predictions/run',
  evaluateModel: process.env.AI_ENDPOINT_EVALUATE_MODEL || '/api/v1/evaluation',
};

const aiClient = axios.create({
  baseURL: env.aiServiceUrl,
  timeout: env.aiServiceTimeoutMs,
  headers: {
    'Content-Type': 'application/json',
  },
});

const buildAiFailure = (capability, endpoint, error) => {
  const status = error.response?.status || null;
  const isUnreachable =
    error.code === 'ECONNREFUSED' ||
    error.code === 'ENOTFOUND' ||
    error.code === 'ECONNABORTED' ||
    !error.response;
  const isNotImplemented = status === 404 || status === 405 || status === 501;

  let integrationStatus = 'error';
  let message = `AI service error for ${capability}`;

  if (isUnreachable) {
    integrationStatus = 'unavailable';
    message = `Python AI service is unreachable at ${env.aiServiceUrl}`;
  } else if (isNotImplemented) {
    integrationStatus = 'pending';
    message = `AI service endpoint (${endpoint}) is not implemented yet`;
  } else if (error.response?.data?.detail) {
    message = error.response.data.detail;
  } else if (error.message) {
    message = error.message;
  }

  logger.warn('AI service request did not complete', {
    capability,
    endpoint,
    integrationStatus,
    status,
    message,
  });

  return {
    ok: false,
    integrationStatus,
    capability,
    endpoint,
    httpStatus: status,
    message,
    data: null,
  };
};

const requestAi = async (capability, method, endpoint, payload = undefined, timeout = env.aiServiceTimeoutMs) => {
  try {
    const response = await aiClient.request({
      method,
      url: endpoint,
      data: payload,
      timeout,
    });
    return {
      ok: true,
      integrationStatus: 'connected',
      capability,
      endpoint,
      httpStatus: response.status,
      message: 'OK',
      data: response.data,
    };
  } catch (error) {
    return buildAiFailure(capability, endpoint, error);
  }
};

export const aiService = {
  getBaseUrl: () => env.aiServiceUrl,
  getEndpoints: () => ({ ...AI_ENDPOINTS }),

  checkHealth: () => requestAi('health', 'GET', AI_ENDPOINTS.health, undefined, 3000),
  fetchAssets: () => requestAi('asset_listing', 'GET', AI_ENDPOINTS.assets),
  runIngestion: (payload = {}) => requestAi('ingestion_run', 'POST', AI_ENDPOINTS.ingestionRun, payload),
  ingestSocial: (payload = {}) => requestAi('social_ingestion', 'POST', AI_ENDPOINTS.ingestSocial, payload),
  ingestNews: (payload = {}) => requestAi('news_ingestion', 'POST', AI_ENDPOINTS.ingestNews, payload),
  getIngestionStatus: () => requestAi('ingestion_status', 'GET', AI_ENDPOINTS.ingestionStatus),
  analyzeSentiment: (payload = {}) => requestAi('sentiment_analysis', 'POST', AI_ENDPOINTS.sentimentAnalyze, payload),
  aggregateSentiment: (payload = {}) => requestAi('sentiment_aggregation', 'POST', AI_ENDPOINTS.sentimentAggregate, payload),
  buildFeatures: (payload = {}) => requestAi('feature_engineering', 'POST', AI_ENDPOINTS.featuresBuild, payload),
  runPricePrediction: (payload = {}) => requestAi('price_prediction', 'POST', AI_ENDPOINTS.predictPrice, payload),
  runModelEvaluation: (ticker) =>
    requestAi('model_evaluation', 'GET', `${AI_ENDPOINTS.evaluateModel}/${encodeURIComponent(ticker)}`),

  async getIntegrationMatrix() {
    const health = await aiService.checkHealth();
    return {
      aiServiceUrl: env.aiServiceUrl,
      reachable: health.ok,
      healthStatus: health.integrationStatus,
      capabilities: {
        health: { endpoint: AI_ENDPOINTS.health, status: health.integrationStatus },
        assetListing: { endpoint: AI_ENDPOINTS.assets, status: health.ok ? 'configured' : 'pending_verification' },
        socialIngestion: { endpoint: AI_ENDPOINTS.ingestSocial, status: 'pending_verification' },
        newsIngestion: { endpoint: AI_ENDPOINTS.ingestNews, status: 'pending_verification' },
        sentimentAnalysis: { endpoint: AI_ENDPOINTS.sentimentAnalyze, status: 'pending_verification' },
        sentimentAggregation: { endpoint: AI_ENDPOINTS.sentimentAggregate, status: 'pending_verification' },
        featureEngineering: { endpoint: AI_ENDPOINTS.featuresBuild, status: 'pending_verification' },
        pricePrediction: { endpoint: AI_ENDPOINTS.predictPrice, status: 'pending_verification' },
        modelEvaluation: { endpoint: AI_ENDPOINTS.evaluateModel, status: 'pending_verification' },
      },
    };
  },
};

export default aiService;
