import { Router } from 'express';
import { listNotifications, markRead } from '../controllers/notificationController.js';
import { protect } from '../middleware/auth.js';
import validate from '../middleware/validate.js';
import { idParam } from './validators.js';

const r = Router();
r.get('/', protect, listNotifications);
r.patch('/:id/read', protect, idParam, validate, markRead);
export default r;
