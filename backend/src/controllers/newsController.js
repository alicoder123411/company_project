import asyncHandler from '../utils/asyncHandler.js';
import { sendSuccess } from '../utils/apiResponse.js';
import newsService from '../services/newsService.js';

export const getNews = asyncHandler(async (req, res) => {
  const limit = Number.parseInt(req.query.limit || '50', 10);
  const articles = await newsService.listNews({ limit });

  return sendSuccess(res, {
    message: 'News articles retrieved successfully',
    data: articles,
    meta: { count: articles.length },
  });
});

export const getNewsByTicker = asyncHandler(async (req, res) => {
  const { ticker } = req.params;
  const limit = Number.parseInt(req.query.limit || '50', 10);
  const articles = await newsService.getNewsByTicker(ticker, { limit });

  return sendSuccess(res, {
    message: `News articles retrieved for ${ticker}`,
    data: articles,
    meta: { count: articles.length },
  });
});

export default {
  getNews,
  getNewsByTicker,
};
