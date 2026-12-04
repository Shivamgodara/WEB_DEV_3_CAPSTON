import { Router } from 'express';
import {
  bootstrapAdmin,
  checkAdminStatus,
  getMe,
  login,
  logout,
  register,
} from '../controllers/authController.ts';
import { protect, requireDatabase } from '../middleware/authMiddleware.ts';

const router = Router();

router.get('/admin-status', requireDatabase, checkAdminStatus);
router.post('/bootstrap-admin', requireDatabase, bootstrapAdmin);
router.post('/register', requireDatabase, register);
router.post('/login', requireDatabase, login);
router.post('/logout', logout);
router.get('/me', requireDatabase, protect, getMe);

export default router;
