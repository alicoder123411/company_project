import asyncHandler from '../utils/asyncHandler.js';
import { sendSuccess, sendError } from '../utils/apiResponse.js';
import evaluationService from '../services/evaluationService.js';

export const getEvaluations = asyncHandler(async (req, res) => {
  const evaluations = await evaluationService.listEvaluations();

  return sendSuccess(res, {
    message: 'Model evaluations retrieved successfully',
    data: evaluations,
    meta: { count: evaluations.length },
  });
});

export const getEvaluationByTicker = asyncHandler(async (req, res) => {
  const { ticker } = req.params;
  const evaluations = await evaluationService.getEvaluationByTicker(ticker);

  return sendSuccess(res, {
    message: `Model evaluations retrieved for ${ticker}`,
    data: evaluations,
    meta: { count: evaluations.length },
  });
});

export const runEvaluation = asyncHandler(async (req, res) => {
  const { ticker } = req.body || {};
  if (!ticker) {
    return sendError(res, {
      statusCode: 400,
      message: 'Ticker is required to run model evaluation',
      code: 'VALIDATION_ERROR',
    });
  }

  const result = await evaluationService.runEvaluation({ ticker });
  if (!result.executed) {
    return sendError(res, {
      statusCode: result.integrationStatus === 'pending' ? 501 : 503,
      message: result.message,
      code: result.integrationStatus === 'pending' ? 'AI_ENDPOINT_PENDING' : 'AI_SERVICE_UNAVAILABLE',
    });
  }

  return sendSuccess(res, {
    statusCode: 201,
    message: result.message,
    data: result.evaluation,
  });
});

export default {
  getEvaluations,
  getEvaluationByTicker,
  runEvaluation,
};
