import express from 'express';
import {
  getProfile,
  updateProfile,
  updatePreferences,
  changePassword,
  deleteAccount,
  getStats,
} from '../controllers/user.controller.js';
import { protect } from '../middleware/auth.middleware.js';
import { authLimiter } from '../middleware/rateLimit.middleware.js';

const router = express.Router();

router.use(protect);

router.get('/profile', getProfile);
router.put('/profile', updateProfile);
router.put('/preferences', updatePreferences);
router.put('/password', authLimiter, changePassword);
router.delete('/me', authLimiter, deleteAccount);
router.get('/stats', getStats);

export default router;
