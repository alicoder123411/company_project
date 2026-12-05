import asyncHandler from '../utils/asyncHandler.js';
import { sendSuccess, sendError } from '../utils/apiResponse.js';
import predictionService from '../services/predictionService.js';

export const getPredictions = asyncHandler(async (req, res) => {
  const limit = Number.parseInt(req.query.limit || '50', 10);
  const predictions = await predictionService.listPredictions({ limit });

  return sendSuccess(res, {
    message: 'Predictions retrieved successfully',
    data: predictions,
    meta: { count: predictions.length },
  });
});

export const getPredictionsByTicker = asyncHandler(async (req, res) => {
  const { ticker } = req.params;
  const limit = Number.parseInt(req.query.limit || '30', 10);
  const predictions = await predictionService.getPredictionsByTicker(ticker, { limit });

  return sendSuccess(res, {
    message: `Predictions retrieved for ${ticker}`,
    data: predictions,
    meta: { count: predictions.length },
  });
});

export const runPrediction = asyncHandler(async (req, res) => {
  const { ticker, horizon } = req.body || {};

  if (!ticker) {
    return sendError(res, {
      statusCode: 400,
      message: 'Ticker is required to run a prediction',
      code: 'VALIDATION_ERROR',
    });
  }

  const result = await predictionService.runPrediction({ ticker, horizon });

  if (!result.executed) {
    const statusCode = result.integrationStatus === 'pending' ? 501 : 503;
    return sendError(res, {
      statusCode,
      message: result.message,
      code: result.integrationStatus === 'pending' ? 'AI_ENDPOINT_PENDING' : 'AI_SERVICE_UNAVAILABLE',
      details: {
        endpoint: result.endpoint,
        integrationStatus: result.integrationStatus,
      },
    });
  }

  return sendSuccess(res, {
    statusCode: 201,
    message: result.message,
    data: result.prediction,
  });
});

export default {
  getPredictions,
  getPredictionsByTicker,
  runPrediction,
};
