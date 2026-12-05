import { Router } from 'express';
import { runIngestion, getIngestionStatus } from '../controllers/ingestionController.js';

const router = Router();

router.post('/run', runIngestion);
router.get('/status', getIngestionStatus);

export default router;
