import { Router } from 'express';
import {
  getSentiment,
  getSentimentByTicker,
  getSentimentHistory,
} from '../controllers/sentimentController.js';

const router = Router();

router.get('/', getSentiment);
router.get('/:ticker', getSentimentByTicker);
router.get('/:ticker/history', getSentimentHistory);

export default router;
