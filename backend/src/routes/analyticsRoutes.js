import { Router } from 'express';
import {
  askQuestion,
  deleteHistoryItem,
  listHistory,
} from '../controllers/analyticsController.js';
import { requireAuth } from '../middleware/authMiddleware.js';
import { aiLimiter } from '../middleware/rateLimitMiddleware.js';

const router = Router();

router.use(requireAuth);

router.post('/ask', aiLimiter, askQuestion);
router.get('/history', listHistory);
router.delete('/history/:id', deleteHistoryItem);

export default router;
