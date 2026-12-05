import PredictionModel from '../models/Prediction.js';
import { isDatabaseConfigured } from '../config/database.js';
import aiService from './aiService.js';

export const predictionService = {
  async listPredictions({ limit = 50 } = {}) {
    if (!isDatabaseConfigured()) {
      return [];
    }
    return PredictionModel.findAll({ limit });
  },

  async getPredictionsByTicker(ticker, { limit = 30 } = {}) {
    if (!isDatabaseConfigured()) {
      return [];
    }
    return PredictionModel.findByTicker(ticker, { limit });
  },

  async runPrediction({ ticker, horizon = 'next_period' } = {}) {
    const aiResult = await aiService.runPricePrediction({ ticker, horizon });

    if (!aiResult.ok) {
      return {
        executed: false,
        integrationStatus: aiResult.integrationStatus,
        message: aiResult.message,
        endpoint: aiResult.endpoint,
        prediction: null,
      };
    }

    if (
      aiResult.data?.status === 'pending' ||
      (aiResult.data?.predicted_price === undefined &&
        aiResult.data?.predicted_close_price === undefined)
    ) {
      return {
        executed: false,
        integrationStatus: 'pending',
        message:
          aiResult.data?.message ||
          'AI prediction endpoint is currently pending model training.',
        endpoint: aiResult.endpoint,
        prediction: null,
      };
    }

    let saved = null;
    if (isDatabaseConfigured() && aiResult.data && aiResult.data.predicted_price !== undefined) {
      saved = await PredictionModel.create({
        ticker: aiResult.data.ticker || ticker,
        current_price: aiResult.data.current_price,
        predicted_price: aiResult.data.predicted_price,
        predicted_direction: aiResult.data.predicted_direction,
        predicted_change_pct: aiResult.data.predicted_change_pct,
        confidence_score: aiResult.data.confidence_score,
        support_level: aiResult.data.support_level,
        resistance_level: aiResult.data.resistance_level,
        model_name: aiResult.data.model_name,
        model_version: aiResult.data.model_version,
        horizon: aiResult.data.horizon || horizon,
        predicted_at: aiResult.data.predicted_at || new Date().toISOString(),
      });
    }

    return {
      executed: true,
      integrationStatus: 'connected',
      message: 'Prediction completed via AI service',
      prediction: saved || aiResult.data,
    };
  },
};

export default predictionService;
