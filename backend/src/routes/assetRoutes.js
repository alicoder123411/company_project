import { Router } from 'express';
import { getAssets, getAssetByTicker } from '../controllers/assetController.js';

const router = Router();

router.get('/', getAssets);
router.get('/:ticker', getAssetByTicker);

export default router;
