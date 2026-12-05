import { Router } from 'express';
import {
  getDashboardSummary,
  getDashboardRankings,
  getDashboardCharts,
} from '../controllers/dashboardController.js';

const router = Router();

router.get('/summary', getDashboardSummary);
router.get('/rankings', getDashboardRankings);
router.get('/charts', getDashboardCharts);

export default router;
