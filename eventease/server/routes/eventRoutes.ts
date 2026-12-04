import { Router } from 'express';
import {
  createEvent,
  deleteEvent,
  getEventById,
  getEvents,
  updateEvent,
} from '../controllers/eventController.ts';
import {
  authorize,
  optionalAuth,
  protect,
  requireDatabase,
} from '../middleware/authMiddleware.ts';
import { uploadEventImage } from '../middleware/uploadMiddleware.ts';

const router = Router();

router.get('/', requireDatabase, optionalAuth, getEvents);
router.get('/:id', requireDatabase, optionalAuth, getEventById);
router.post(
  '/',
  requireDatabase,
  protect,
  authorize('organizer', 'admin'),
  uploadEventImage.single('eventImage'),
  createEvent
);
router.put(
  '/:id',
  requireDatabase,
  protect,
  authorize('organizer', 'admin'),
  uploadEventImage.single('eventImage'),
  updateEvent
);
router.delete('/:id', requireDatabase, protect, authorize('organizer', 'admin'), deleteEvent);

export default router;
