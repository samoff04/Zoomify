import express from 'express';
import { body } from 'express-validator';
import {
  register, login, logout, logoutOthers, getMe,
  googleLogin, forgotPassword, resetPassword, getAuthConfig,
} from '../controllers/auth.controller.js';
import { protect } from '../middleware/auth.middleware.js';
import { validate } from '../middleware/validate.middleware.js';
import { authLimiter, forgotLimiter } from '../middleware/rateLimit.middleware.js';

const router = express.Router();

router.post(
  '/register',
  authLimiter,
  body('name')
    .trim()
    .isLength({ min: 2, max: 50 })
    .withMessage('Name must be 2-50 characters'),

  body('email')
    .isEmail()
    .normalizeEmail()
    .withMessage('Valid email required'),

  body('password')
    .isLength({ min: 6 })
    .withMessage('Password must be at least 6 characters'),

  validate,
  register
);

router.post(
  '/login',
  authLimiter,

  body('email')
    .isEmail()
    .normalizeEmail()
    .withMessage('Valid email required'),

  body('password')
    .notEmpty()
    .withMessage('Password is required'),

  validate,
  login
);

router.get('/config', getAuthConfig);
router.post('/google', authLimiter, googleLogin);

router.post(
  '/forgot-password',
  forgotLimiter,
  body('email').isEmail().normalizeEmail().withMessage('Valid email required'),
  validate,
  forgotPassword
);

router.post(
  '/reset-password/:token',
  authLimiter,
  body('password').isLength({ min: 6 }).withMessage('Password must be at least 6 characters'),
  validate,
  resetPassword
);

router.post('/logout', protect, logout);
router.post('/logout-others', protect, logoutOthers);
router.get('/me', protect, getMe);

export default router;