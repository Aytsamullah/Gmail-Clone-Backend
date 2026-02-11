import { GoogleGenerativeAI } from "@google/generative-ai";
import dotenv from 'dotenv';
dotenv.config();

if (!process.env.GEMINI_API_KEY) {
    console.warn("⚠️  GEMINI_API_KEY is not set in environment variables. AI features will not work.");
}

const genAI = process.env.GEMINI_API_KEY ? new GoogleGenerativeAI(process.env.GEMINI_API_KEY) : null;

// Helper: wait for a given number of milliseconds
const sleep = (ms) => new Promise(resolve => setTimeout(resolve, ms));

export const generateEmail = async (instruction, tone = 'professional') => {
    if (!genAI) {
        throw new Error("GEMINI_API_KEY is not configured. Please add it to your .env file.");
    }

    // Free-tier compatible models — lighter models first (separate quota pools)
    const models = ["gemini-2.0-flash-lite", "gemini-2.0-flash", "gemini-2.5-flash-lite"];
    let lastError = null;

    for (const modelName of models) {
        try {
            console.log(`AI Service: Trying model ${modelName}...`);
            const model = genAI.getGenerativeModel({ model: modelName });

            const prompt = `Write an email based on the following instruction: "${instruction}".

Tone: ${tone}.

The email should be well-formatted using HTML tags (<p>, <br>, <b>) for structure, but do not include <html>, <head>, or <body> tags. Just return the inner body content.
Do not include variables like [Name] unless necessary context is missing.
Keep it concise and ready to send.`;

            const result = await model.generateContent(prompt);
            const response = await result.response;
            const text = response.text();

            // Clean up markdown code blocks if present
            const cleanText = text.replace(/```html/g, '').replace(/```/g, '').trim();

            console.log(`AI Service: ✅ Success with model ${modelName}`);
            return cleanText;
        } catch (modelError) {
            console.error(`AI Service: Model ${modelName} failed:`, modelError.message);
            lastError = modelError;
            // Immediately try next model
        }
    }

    // All models failed — provide a user-friendly error message
    const errorMessage = lastError?.message || "Unknown error";
    if (lastError?.status === 429 || errorMessage.includes('429') || errorMessage.includes('quota')) {
        throw new Error(
            "Free-tier API quota exceeded. The Gemini free plan allows limited requests per minute/day. " +
            "Please wait a minute and try again, or upgrade to a paid plan at https://ai.google.dev"
        );
    }
    if (lastError?.status === 403 || errorMessage.includes('403')) {
        throw new Error(
            "API key doesn't have permission. Please check that the Gemini API is enabled in your Google Cloud Console."
        );
    }
    if (lastError?.status === 400 || errorMessage.includes('400')) {
        throw new Error(
            "Invalid request. Please check your API key is correct in the .env file."
        );
    }

    throw new Error("Failed to generate email: " + errorMessage);
};

export const summarizeEmail = async (content) => {
    if (!genAI) {
        throw new Error("GEMINI_API_KEY is not configured.");
    }

    // Prioritize Gemini 2.5 Flash Lite for summarization as requested
    const models = ["gemini-2.5-flash-lite", "gemini-2.0-flash-lite", "gemini-1.5-flash"];
    let lastError = null;

    for (const modelName of models) {
        try {
            console.log(`AI Service: Summarizing with model ${modelName}...`);
            const model = genAI.getGenerativeModel({ model: modelName });

            const prompt = `Summarize the following email content concisely in 2-3 sentences:
            
"${content}"

Keep the tone professional and neutral.`;

            const result = await model.generateContent(prompt);
            const response = await result.response;
            return response.text().trim();
        } catch (modelError) {
            console.error(`AI Service: Model ${modelName} failed to summarize:`, modelError.message);
            lastError = modelError;
            // Try next model
        }
    }

    throw new Error("Failed to summarize email: " + (lastError?.message || "Unknown error"));
};
