import express from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import { config } from './config/config.js';
import { connectDB } from './config/database.js';

const app = express();

// Connect to MongoDB
connectDB();

// Middleware
app.use(cors({
    origin: config.frontendUrl,
    credentials: true,
}));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

// Health check route
app.get('/health', (req, res) => {
    res.json({ status: 'OK', message: 'Gmail Clone API is running' });
});

// Routes
import authRoutes from './routes/authRoutes.js';
import emailRoutes from './routes/emailRoutes.js';

import aiRoutes from './routes/aiRoutes.js';

app.use('/auth', authRoutes);
app.use('/api/emails', emailRoutes);

app.use('/api/ai', aiRoutes);


// Error handling middleware
app.use((err, req, res, next) => {
    console.error('Error:', err.stack);

    // Log to file for debugging
    import('fs').then(fs => {
        const logMessage = `[${new Date().toISOString()}] ${err.stack}\n`;
        fs.appendFile('error.log', logMessage, (e) => {
            if (e) console.error('Failed to write to error log:', e);
        });
    });

    res.status(500).json({
        success: false,
        message: err.message || 'Internal server error',
    });
});

// Start server
app.listen(config.port, () => {
    console.log(`🚀 Server running on http://localhost:${config.port}`);
    console.log(`📧 Gmail Clone Backend - ${config.nodeEnv} mode`);
});

export default app;
