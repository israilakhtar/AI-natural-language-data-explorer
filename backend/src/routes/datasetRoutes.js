import { Router } from 'express';
import {
  deleteDataset,
  getDataset,
  listDatasets,
  previewDataset,
  uploadDataset,
} from '../controllers/datasetController.js';
import { requireAuth } from '../middleware/authMiddleware.js';
import { uploadDatasetMiddleware } from '../middleware/uploadMiddleware.js';

const router = Router();

router.use(requireAuth);

router.post('/upload', uploadDatasetMiddleware, uploadDataset);
router.get('/', listDatasets);
router.get('/:id', getDataset);
router.get('/:id/preview', previewDataset);
router.delete('/:id', deleteDataset);

export default router;
