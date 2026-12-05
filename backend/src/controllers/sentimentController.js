import asyncHandler from '../utils/asyncHandler.js';
import { sendSuccess, sendError } from '../utils/apiResponse.js';
import sentimentService from '../services/sentimentService.js';

export const getSentiment = asyncHandler(async (req, res) => {
  const data = await sentimentService.getAllSentiment();

  return sendSuccess(res, {
    message: 'Sentiment summary retrieved successfully',
    data,
  });
});

export const getSentimentByTicker = asyncHandler(async (req, res) => {
  const { ticker } = req.params;
  const data = await sentimentService.getSentimentByTicker(ticker);

  if (!data) {
    return sendError(res, {
      statusCode: 503,
      message: 'Database is not configured to retrieve sentiment records',
      code: 'DB_NOT_CONFIGURED',
    });
  }

  return sendSuccess(res, {
    message: `Sentiment retrieved for ${ticker}`,
    data,
  });
});

export const getSentimentHistory = asyncHandler(async (req, res) => {
  const { ticker } = req.params;
  const limit = Number.parseInt(req.query.limit || '60', 10);
  const history = await sentimentService.getSentimentHistory(ticker, { limit });

  return sendSuccess(res, {
    message: `Sentiment history retrieved for ${ticker}`,
    data: history,
    meta: { count: history.length },
  });
});

export default {
  getSentiment,
  getSentimentByTicker,
  getSentimentHistory,
};
