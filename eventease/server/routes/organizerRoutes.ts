import { Router } from 'express';
import {
  getMyOrganizerProfile,
  getOrganizerStats,
  upsertOrganizerProfile,
} from '../controllers/organizerController.ts';
import { authorize, protect, requireDatabase } from '../middleware/authMiddleware.ts';

const router = Router();

router.use(requireDatabase, protect, authorize('organizer', 'admin'));

router.get('/profile', getMyOrganizerProfile);
router.put('/profile', upsertOrganizerProfile);
router.get('/stats', getOrganizerStats);

export default router;
