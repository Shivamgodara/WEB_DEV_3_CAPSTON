import { Router } from 'express';
import {
  approveOrRejectEvent,
  deleteEventAdmin,
  getAdminDashboard,
  getAllBookingsAdmin,
  getAllEventsAdmin,
  getAllUsers,
} from '../controllers/adminController.ts';
import { authorize, protect, requireDatabase } from '../middleware/authMiddleware.ts';

const router = Router();

router.use(requireDatabase, protect, authorize('admin'));

router.get('/dashboard', getAdminDashboard);
router.get('/users', getAllUsers);
router.get('/events', getAllEventsAdmin);
router.get('/bookings', getAllBookingsAdmin);
router.put('/events/:id/approval', approveOrRejectEvent);
router.delete('/events/:id', deleteEventAdmin);

export default router;
