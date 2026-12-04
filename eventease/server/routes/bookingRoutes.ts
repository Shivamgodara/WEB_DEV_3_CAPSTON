import { Router } from 'express';
import {
  cancelBooking,
  createBooking,
  getBookingById,
  getMyBookings,
  getOrganizerBookings,
} from '../controllers/bookingController.ts';
import { authorize, protect, requireDatabase } from '../middleware/authMiddleware.ts';

const router = Router();

router.post('/', requireDatabase, protect, authorize('participant', 'admin'), createBooking);
router.get('/my-bookings', requireDatabase, protect, getMyBookings);
router.get(
  '/organizer',
  requireDatabase,
  protect,
  authorize('organizer', 'admin'),
  getOrganizerBookings
);
router.get('/:id', requireDatabase, protect, getBookingById);
router.put('/:id/cancel', requireDatabase, protect, cancelBooking);

export default router;
