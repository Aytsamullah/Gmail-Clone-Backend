import User from '../models/User.js';
import { verifyToken } from '../utils/jwt.js';
import { refreshAccessToken } from '../utils/googleAuth.js';

/**
 * Middleware to protect routes - requires valid JWT
 */
export const authenticate = async (req, res, next) => {
    try {
        // Get token from cookie or Authorization header
        const token = req.cookies.token || req.headers.authorization?.replace('Bearer ', '');

        if (!token) {
            return res.status(401).json({
                success: false,
                message: 'Authentication required',
            });
        }

        // Verify JWT
        const decoded = verifyToken(token);

        // Find user
        const user = await User.findById(decoded.userId);
        if (!user) {
            return res.status(401).json({
                success: false,
                message: 'User not found',
            });
        }

        // Check if access token is expired and refresh if needed
        if (user.isTokenExpired()) {
            try {
                const newTokens = await refreshAccessToken(user.refreshToken);

                // Update user with new tokens
                user.accessToken = newTokens.access_token;
                user.tokenExpiry = new Date(Date.now() + newTokens.expiry_date);
                await user.save();

                console.log('✅ Access token refreshed for user:', user.email);
            } catch (error) {
                return res.status(401).json({
                    success: false,
                    message: 'Failed to refresh access token. Please login again.',
                });
            }
        }

        // Attach user to request
        req.user = user;
        next();
    } catch (error) {
        return res.status(401).json({
            success: false,
            message: error.message || 'Authentication failed',
        });
    }
};
