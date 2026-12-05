import asyncHandler from '../utils/asyncHandler.js';
import { sendSuccess } from '../utils/apiResponse.js';
import dashboardService from '../services/dashboardService.js';

export const getDashboardSummary = asyncHandler(async (req, res) => {
  const summary = await dashboardService.getSummary();

  return sendSuccess(res, {
    message: 'Dashboard summary retrieved successfully',
    data: summary,
  });
});

export const getDashboardRankings = asyncHandler(async (req, res) => {
  const rankings = await dashboardService.getRankings();

  return sendSuccess(res, {
    message: 'Dashboard rankings retrieved successfully',
    data: rankings,
  });
});

export const getDashboardCharts = asyncHandler(async (req, res) => {
  const charts = await dashboardService.getCharts();

  return sendSuccess(res, {
    message: 'Dashboard chart data retrieved successfully',
    data: charts,
  });
});

export default {
  getDashboardSummary,
  getDashboardRankings,
  getDashboardCharts,
};
