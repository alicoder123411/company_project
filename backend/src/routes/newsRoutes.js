import { Router } from 'express';
import { getNews, getNewsByTicker } from '../controllers/newsController.js';

const router = Router();

router.get('/', getNews);
router.get('/:ticker', getNewsByTicker);

export default router;
