import express from 'express';
import { generateEmail } from '../services/aiService.js';
// We might want to add authMiddleware here if we want to restrict to logged in users
// import { protect } from '../middleware/authMiddleware.js'; 

const router = express.Router();

router.post('/generate', async (req, res) => {
    try {
        const { instruction, tone } = req.body;

        if (!instruction) {
            return res.status(400).json({ success: false, message: 'Instruction is required' });
        }

        const emailContent = await generateEmail(instruction, tone);

        res.json({
            success: true,
            email: emailContent
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
});

export default router;
