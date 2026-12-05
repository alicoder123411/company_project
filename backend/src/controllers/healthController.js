import asyncHandler from '../utils/asyncHandler.js';
import { sendSuccess } from '../utils/apiResponse.js';
import { checkDatabaseHealth } from '../config/database.js';
import aiService from '../services/aiService.js';

export const getHealth = asyncHandler(async (req, res) => {
  const [database, aiHealth] = await Promise.all([
    checkDatabaseHealth(),
    aiService.checkHealth(),
  ]);

  return sendSuccess(res, {
    message: 'Backend service is running',
    data: {
      service: 'hengseng-backend',
      status: 'up',
      timestamp: new Date().toISOString(),
      uptimeSeconds: Math.round(process.uptime()),
      database,
      aiService: {
        url: aiService.getBaseUrl(),
        reachable: aiHealth.ok,
        status: aiHealth.integrationStatus,
        message: aiHealth.message,
      },
    },
  });
});

export default { getHealth };
