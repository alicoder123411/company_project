import { Router } from 'express';
import {
  getEvaluations,
  getEvaluationByTicker,
  runEvaluation,
} from '../controllers/evaluationController.js';

const router = Router();

router.get('/', getEvaluations);
router.post('/run', runEvaluation);
router.get('/:ticker', getEvaluationByTicker);

export default router;
