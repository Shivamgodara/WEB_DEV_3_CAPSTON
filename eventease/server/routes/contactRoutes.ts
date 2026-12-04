import { Router } from 'express';
import { submitContactMessage } from '../controllers/contactController.ts';
import { requireDatabase } from '../middleware/authMiddleware.ts';

const router = Router();

router.post('/', requireDatabase, submitContactMessage);

export default router;
