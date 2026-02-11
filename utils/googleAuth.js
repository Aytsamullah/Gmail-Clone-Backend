import { google } from 'googleapis';
import { config } from '../config/config.js';

// Create OAuth2 client
export const oauth2Client = new google.auth.OAuth2(
    config.google.clientId,
    config.google.clientSecret,
    config.google.redirectUri
);

// Gmail API scopes
export const SCOPES = [
    'https://mail.google.com/',
    'https://www.googleapis.com/auth/gmail.readonly',
    'https://www.googleapis.com/auth/gmail.send',
    'https://www.googleapis.com/auth/gmail.modify',
    'https://www.googleapis.com/auth/userinfo.email',
    'https://www.googleapis.com/auth/userinfo.profile',
];

/**
 * Generate Google OAuth URL for user consent
 */
export const getAuthUrl = () => {
    return oauth2Client.generateAuthUrl({
        access_type: 'offline', // Gets refresh token
        scope: SCOPES,
        prompt: 'consent', // Force consent screen to get refresh token every time
    });
};

/**
 * Exchange authorization code for tokens
 */
export const getTokensFromCode = async (code) => {
    try {
        const { tokens } = await oauth2Client.getToken(code);
        return tokens;
    } catch (error) {
        throw new Error(`Failed to exchange code for tokens: ${error.message}`);
    }
};

/**
 * Refresh access token using refresh token
 */
export const refreshAccessToken = async (refreshToken) => {
    try {
        oauth2Client.setCredentials({
            refresh_token: refreshToken,
        });

        const { credentials } = await oauth2Client.refreshAccessToken();
        return credentials;
    } catch (error) {
        throw new Error(`Failed to refresh access token: ${error.message}`);
    }
};

/**
 * Get user info from Google
 */
export const getUserInfo = async (accessToken) => {
    try {
        oauth2Client.setCredentials({
            access_token: accessToken,
        });

        const oauth2 = google.oauth2({ version: 'v2', auth: oauth2Client });
        const { data } = await oauth2.userinfo.get();

        return {
            googleId: data.id,
            email: data.email,
            name: data.name,
            picture: data.picture,
        };
    } catch (error) {
        throw new Error(`Failed to get user info: ${error.message}`);
    }
};

/**
 * Create Gmail API client with user's credentials
 */
export const getGmailClient = (accessToken, refreshToken) => {
    oauth2Client.setCredentials({
        access_token: accessToken,
        refresh_token: refreshToken,
    });

    return google.gmail({ version: 'v1', auth: oauth2Client });
};
