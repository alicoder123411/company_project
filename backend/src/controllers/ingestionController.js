import asyncHandler from '../utils/asyncHandler.js';
import { sendSuccess } from '../utils/apiResponse.js';
import ingestionService from '../services/ingestionService.js';

export const runIngestion = asyncHandler(async (req, res) => {
  const { ticker = null, sources = ['social', 'news'] } = req.body || {};
  const result = await ingestionService.runIngestion({ ticker, sources });

  return sendSuccess(res, {
    statusCode: result.executed ? 202 : 200,
    message: result.message,
    data: result,
  });
});

export const getIngestionStatus = asyncHandler(async (req, res) => {
  const status = await ingestionService.getStatus();

  return sendSuccess(res, {
    message: 'Ingestion integration status retrieved',
    data: status,
  });
});

export default {
  runIngestion,
  getIngestionStatus,
};
