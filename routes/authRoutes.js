import express from 'express';
import {
    googleAuth,
    googleCallback,
    getCurrentUser,
    logout,
} from '../controllers/authController.js';
import { authenticate } from '../middleware/auth.js';

const router = express.Router();

// @route   GET /auth/google
// @desc    Get Google OAuth URL
// @access  Public
router.get('/google', googleAuth);

// @route   GET /auth/google/callback
// @desc    Handle OAuth callback
// @access  Public
router.get('/google/callback', googleCallback);

// @route   GET /auth/me
// @desc    Get current user
// @access  Private
router.get('/me', authenticate, getCurrentUser);

// @route   POST /auth/logout
// @desc    Logout user
// @access  Private
router.post('/logout', authenticate, logout);

export default router;
