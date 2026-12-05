import asyncHandler from '../utils/asyncHandler.js';
import { sendSuccess, sendError } from '../utils/apiResponse.js';
import assetService from '../services/assetService.js';

export const getAssets = asyncHandler(async (req, res) => {
  const { search = '', exchange = '' } = req.query;
  const result = await assetService.listAssets({ search, exchange });

  return sendSuccess(res, {
    message: result.message || 'Assets retrieved successfully',
    data: result.items,
    meta: {
      count: result.items.length,
      source: result.source,
    },
  });
});

export const getAssetByTicker = asyncHandler(async (req, res) => {
  const { ticker } = req.params;
  const details = await assetService.getAssetDetails(ticker);

  if (!details) {
    return sendError(res, {
      statusCode: 404,
      message: `Asset not found for ticker ${ticker}`,
      code: 'ASSET_NOT_FOUND',
    });
  }

  return sendSuccess(res, {
    message: 'Asset details retrieved successfully',
    data: details,
  });
});

export default {
  getAssets,
  getAssetByTicker,
};
