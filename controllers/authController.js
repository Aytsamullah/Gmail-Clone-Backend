import User from '../models/User.js';
import { getAuthUrl, getTokensFromCode, getUserInfo } from '../utils/googleAuth.js';
import { generateToken } from '../utils/jwt.js';
import { config } from '../config/config.js';

/**
 * GET /auth/google
 * Redirect user to Google OAuth consent screen
 */
export const googleAuth = (req, res) => {
    try {
        const authUrl = getAuthUrl();
        res.json({
            success: true,
            authUrl,
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message,
        });
    }
};

/**
 * GET /auth/google/callback
 * Handle OAuth callback from Google
 */
export const googleCallback = async (req, res) => {
    try {
        const { code } = req.query;

        if (!code) {
            return res.status(400).json({
                success: false,
                message: 'Authorization code is missing',
            });
        }

        // Exchange code for tokens
        const tokens = await getTokensFromCode(code);

        if (!tokens.access_token || !tokens.refresh_token) {
            return res.status(400).json({
                success: false,
                message: 'Failed to get tokens from Google',
            });
        }

        // Get user info from Google
        const userInfo = await getUserInfo(tokens.access_token);

        // Find or create user in database
        let user = await User.findOne({ googleId: userInfo.googleId });

        if (user) {
            // Update existing user's tokens
            user.accessToken = tokens.access_token;
            user.refreshToken = tokens.refresh_token;
            user.tokenExpiry = new Date(tokens.expiry_date);
            user.name = userInfo.name;
            user.picture = userInfo.picture;
            await user.save();
        } else {
            // Create new user
            user = await User.create({
                googleId: userInfo.googleId,
                email: userInfo.email,
                name: userInfo.name,
                picture: userInfo.picture,
                accessToken: tokens.access_token,
                refreshToken: tokens.refresh_token,
                tokenExpiry: new Date(tokens.expiry_date),
            });
        }

        // Generate JWT for session
        const jwtToken = generateToken(user._id);

        // Set cookie
        res.cookie('token', jwtToken, {
            httpOnly: true,
            secure: config.nodeEnv === 'production',
            maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
            sameSite: 'lax',
        });

        // Redirect to frontend
        res.redirect(`${config.frontendUrl}/auth/success?token=${jwtToken}`);
    } catch (error) {
        console.error('OAuth callback error:', error);
        res.redirect(`${config.frontendUrl}/auth/error?message=${encodeURIComponent(error.message)}`);
    }
};

/**
 * GET /auth/me
 * Get current user info
 */
export const getCurrentUser = async (req, res) => {
    try {
        const user = await User.findById(req.user._id).select('-accessToken -refreshToken');

        res.json({
            success: true,
            user: {
                id: user._id,
                email: user.email,
                name: user.name,
                picture: user.picture,
            },
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message,
        });
    }
};

/**
 * POST /auth/logout
 * Logout user
 */
export const logout = (req, res) => {
    try {
        res.clearCookie('token');
        res.json({
            success: true,
            message: 'Logged out successfully',
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message,
        });
    }
};
