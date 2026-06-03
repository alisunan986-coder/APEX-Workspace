import express from 'express';
import { body } from 'express-validator';
import { register, login, me } from '../controllers/authController.js';
import authMiddleware from '../middleware/authMiddleware.js';

const router = express.Router();

/**
 * Route: POST /api/auth/register
 * Request validation for name, email, and password
 */
router.post(
  '/register',
  [
    body('name')
      .notEmpty()
      .withMessage('Name is required')
      .trim(),
    body('email')
      .isEmail()
      .withMessage('Please enter a valid email address')
      .normalizeEmail(),
    body('password')
      .isLength({ min: 6 })
      .withMessage('Password must be at least 6 characters long')
  ],
  register
);

/**
 * Route: POST /api/auth/login
 * Request validation for email and password
 */
router.post(
  '/login',
  [
    body('email')
      .isEmail()
      .withMessage('Please enter a valid email address')
      .normalizeEmail(),
    body('password')
      .notEmpty()
      .withMessage('Password is required')
  ],
  login
);

/**
 * Route: GET /api/auth/me
 * Protected router using our custom JWT validation middleware
 */
router.get('/me', authMiddleware, me);

export default router;
