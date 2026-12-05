import EvaluationModel from '../models/Evaluation.js';
import { isDatabaseConfigured } from '../config/database.js';
import aiService from './aiService.js';

export const evaluationService = {
  async listEvaluations() {
    if (!isDatabaseConfigured()) {
      return [];
    }
    return EvaluationModel.findAll();
  },

  async getEvaluationByTicker(ticker) {
    if (!isDatabaseConfigured()) {
      return [];
    }
    return EvaluationModel.findByTicker(ticker);
  },

  async runEvaluation({ ticker }) {
    const aiResult = await aiService.runModelEvaluation(ticker);

    if (!aiResult.ok || !aiResult.data) {
      return {
        executed: false,
        integrationStatus: aiResult.integrationStatus,
        message: aiResult.message,
        endpoint: aiResult.endpoint,
        evaluation: null,
      };
    }

    let saved = null;
    if (isDatabaseConfigured()) {
      saved = await EvaluationModel.create(aiResult.data);
    }

    return {
      executed: true,
      integrationStatus: 'connected',
      message: `Out-of-sample evaluation completed for ${ticker.toUpperCase()}`,
      evaluation: saved || aiResult.data,
    };
  },
};

export default evaluationService;
