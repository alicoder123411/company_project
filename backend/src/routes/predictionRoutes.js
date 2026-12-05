import { Router } from 'express';
import {
  getPredictions,
  getPredictionsByTicker,
  runPrediction,
} from '../controllers/predictionController.js';

const router = Router();

router.get('/', getPredictions);
router.get('/:ticker', getPredictionsByTicker);
router.post('/run', runPrediction);

export default router;
