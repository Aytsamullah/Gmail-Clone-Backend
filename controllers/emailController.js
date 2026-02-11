import {
    fetchMessages,
    fetchMessageById,
    markAsRead,
    markAsUnread,
    trashMessage,
    untrashMessage,
    permanentlyDeleteMessage,
    searchMessages,
    getAttachment,
    starMessage,
    unstarMessage,
} from '../utils/gmailUtils.js';
import {
    sendEmail,
    replyToEmail,
    forwardEmail,
    saveDraft,
    getDrafts,
    deleteDraft,
} from '../utils/emailSender.js';
import { summarizeEmail } from '../services/aiService.js';

/**
 * POST /api/emails/upload
 * Upload a temporary attachment
 */
export const uploadAttachment = async (req, res) => {
    console.log('Received file upload request');
    if (req.file) {
        console.log(`File uploaded: ${req.file.originalname}, Size: ${req.file.size}, Path: ${req.file.path}`);
    }
    try {
        if (!req.file) {
            return res.status(400).json({
                success: false,
                message: 'No file uploaded',
            });
        }

        res.json({
            success: true,
            file: {
                originalname: req.file.originalname,
                mimetype: req.file.mimetype,
                size: req.file.size,
                path: req.file.path,
                filename: req.file.filename,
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
 * GET /api/emails/inbox
 * Fetch inbox messages
 */
export const getInbox = async (req, res) => {
    try {
        const { maxResults = 50, pageToken } = req.query;

        const result = await fetchMessages(
            req.user,
            ['INBOX'],
            parseInt(maxResults),
            pageToken
        );

        // Fetch basic info for each message
        const messagesWithDetails = await Promise.all(
            (result.messages || []).map(async (msg) => {
                try {
                    return await fetchMessageById(req.user, msg.id);
                } catch (error) {
                    console.error(`Error fetching message ${msg.id}:`, error);
                    return null;
                }
            })
        );

        res.json({
            success: true,
            messages: messagesWithDetails.filter(m => m !== null),
            nextPageToken: result.nextPageToken,
            total: result.resultSizeEstimate,
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message,
        });
    }
};

/**
 * GET /api/emails/sent
 * Fetch sent messages
 */
export const getSent = async (req, res) => {
    try {
        const { maxResults = 50, pageToken } = req.query;

        const result = await fetchMessages(
            req.user,
            ['SENT'],
            parseInt(maxResults),
            pageToken
        );

        const messagesWithDetails = await Promise.all(
            (result.messages || []).map(async (msg) => {
                try {
                    return await fetchMessageById(req.user, msg.id);
                } catch (error) {
                    console.error(`Error fetching message ${msg.id}:`, error);
                    return null;
                }
            })
        );

        res.json({
            success: true,
            messages: messagesWithDetails.filter(m => m !== null),
            nextPageToken: result.nextPageToken,
            total: result.resultSizeEstimate,
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message,
        });
    }
};



/**
 * GET /api/emails/starred
 * Fetch starred messages
 */
export const getStarred = async (req, res) => {
    try {
        const { maxResults = 50, pageToken } = req.query;

        const result = await fetchMessages(
            req.user,
            ['STARRED'],
            parseInt(maxResults),
            pageToken
        );

        const messagesWithDetails = await Promise.all(
            (result.messages || []).map(async (msg) => {
                try {
                    return await fetchMessageById(req.user, msg.id);
                } catch (error) {
                    console.error(`Error fetching message ${msg.id}:`, error);
                    return null;
                }
            })
        );

        res.json({
            success: true,
            messages: messagesWithDetails.filter(m => m !== null),
            nextPageToken: result.nextPageToken,
            total: result.resultSizeEstimate,
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message,
        });
    }
};

/**
 * GET /api/emails/:id
 * Fetch single message by ID
 */
export const getMessage = async (req, res) => {
    try {
        const { id } = req.params;

        const message = await fetchMessageById(req.user, id);

        res.json({
            success: true,
            message,
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message,
        });
    }
};

/**
 * POST /api/emails/:id/summarize
 * Summarize an email
 */
export const summarize = async (req, res) => {
    try {
        const { id } = req.params;

        // Fetch the email content first
        const message = await fetchMessageById(req.user, id);

        if (!message) {
            return res.status(404).json({
                success: false,
                message: 'Email not found',
            });
        }

        // Prefer text body, fallback to snippet or cleaned HTML
        const contentToSummarize = message.body?.text || message.snippet || 'No content to summarize.';

        const summary = await summarizeEmail(contentToSummarize);

        res.json({
            success: true,
            summary,
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message,
        });
    }
};

/**
 * PATCH /api/emails/:id/read
 * Mark message as read
 */
export const markRead = async (req, res) => {
    try {
        const { id } = req.params;

        await markAsRead(req.user, id);

        res.json({
            success: true,
            message: 'Message marked as read',
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message,
        });
    }
};

/**
 * PATCH /api/emails/:id/unread
 * Mark message as unread
 */
export const markUnread = async (req, res) => {
    try {
        const { id } = req.params;

        await markAsUnread(req.user, id);

        res.json({
            success: true,
            message: 'Message marked as unread',
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message,
        });
    }
};



/**
 * PATCH /api/emails/:id/star
 * Star a message
 */
export const star = async (req, res) => {
    try {
        const { id } = req.params;

        await starMessage(req.user, id);

        res.json({
            success: true,
            message: 'Message starred',
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message,
        });
    }
};

/**
 * PATCH /api/emails/:id/unstar
 * Unstar a message
 */
export const unstar = async (req, res) => {
    try {
        const { id } = req.params;

        await unstarMessage(req.user, id);

        res.json({
            success: true,
            message: 'Message unstarred',
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message,
        });
    }
};

/**
 * DELETE /api/emails/:id
 * Move message to trash
 */
export const deleteMessage = async (req, res) => {
    try {
        const { id } = req.params;

        await trashMessage(req.user, id);

        res.json({
            success: true,
            message: 'Message moved to trash',
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message,
        });
    }
};

/**
 * GET /api/emails/trash
 * Fetch trashed messages
 */
export const getTrash = async (req, res) => {
    try {
        const { maxResults = 50, pageToken } = req.query;

        const result = await fetchMessages(
            req.user,
            ['TRASH'],
            parseInt(maxResults),
            pageToken
        );

        const messagesWithDetails = await Promise.all(
            (result.messages || []).map(async (msg) => {
                try {
                    return await fetchMessageById(req.user, msg.id);
                } catch (error) {
                    console.error(`Error fetching message ${msg.id}:`, error);
                    return null;
                }
            })
        );

        res.json({
            success: true,
            messages: messagesWithDetails.filter(m => m !== null),
            nextPageToken: result.nextPageToken,
            total: result.resultSizeEstimate,
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message,
        });
    }
};

/**
 * POST /api/emails/:id/untrash
 * Restore message from trash
 */
export const restoreMessage = async (req, res) => {
    try {
        const { id } = req.params;

        await untrashMessage(req.user, id);

        res.json({
            success: true,
            message: 'Message restored from trash',
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message,
        });
    }
};

/**
 * DELETE /api/emails/:id/permanent
 * Permanently delete a message
 */
export const permanentDelete = async (req, res) => {
    try {
        const { id } = req.params;

        await permanentlyDeleteMessage(req.user, id);

        res.json({
            success: true,
            message: 'Message permanently deleted',
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message,
        });
    }
};

/**
 * GET /api/emails/search
 * Search messages
 */
export const search = async (req, res) => {
    try {
        const { q, maxResults = 50 } = req.query;

        if (!q) {
            return res.status(400).json({
                success: false,
                message: 'Search query is required',
            });
        }

        const messages = await searchMessages(req.user, q, parseInt(maxResults));

        // Fetch details for search results
        const messagesWithDetails = await Promise.all(
            (messages || []).map(async (msg) => {
                try {
                    return await fetchMessageById(req.user, msg.id);
                } catch (error) {
                    console.error(`Error fetching message ${msg.id}:`, error);
                    return null;
                }
            })
        );

        res.json({
            success: true,
            messages: messagesWithDetails.filter(m => m !== null),
            query: q,
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message,
        });
    }
};

/**
 * GET /api/emails/:messageId/attachments/:attachmentId
 * Download attachment
 */
export const downloadAttachment = async (req, res) => {
    try {
        const { messageId, attachmentId } = req.params;

        const attachmentData = await getAttachment(req.user, messageId, attachmentId);

        // Decode base64
        const buffer = Buffer.from(attachmentData, 'base64');

        res.json({
            success: true,
            data: attachmentData, // Base64 encoded
            size: buffer.length,
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message,
        });
    }
};

/**
 * POST /api/emails/send
 * Send a new email
 */
export const send = async (req, res) => {
    try {
        const { to, subject, body, cc, bcc } = req.body;
        let attachments = [];

        // Handle pre-uploaded attachments (metadata in body)
        if (req.body.attachments) {
            try {
                const parsed = typeof req.body.attachments === 'string'
                    ? JSON.parse(req.body.attachments)
                    : req.body.attachments;
                if (Array.isArray(parsed)) {
                    attachments = [...attachments, ...parsed];
                }
            } catch (e) {
                console.error('Error parsing attachments:', e);
            }
        }

        // Handle direct uploads (if any)
        if (req.files && req.files.length > 0) {
            attachments = [...attachments, ...req.files];
        }

        if (!to || !subject || (!body && attachments.length === 0)) {
            return res.status(400).json({
                success: false,
                message: 'To, subject, and body (or an attachment) are required',
            });
        }

        console.log(`Processing send request for: ${to}, subject: ${subject}`);
        console.log(`Attachments length: ${attachments.length}`);

        const result = await sendEmail(req.user, { to, subject, body, cc, bcc, attachments });
        console.log('Email sent successfully via Gmail API');

        res.json({
            success: true,
            message: 'Email sent successfully',
            data: result,
        });
    } catch (error) {
        console.error('Send Error:', error);

        // Log to file
        import('fs').then(fs => {
            const logMessage = `[${new Date().toISOString()}] Send Error: ${error.stack}\n`;
            fs.appendFile('controller_error.log', logMessage, (e) => {
                if (e) console.error('Failed to write to controller log:', e);
            });
        });

        res.status(500).json({
            success: false,
            message: error.message,
        });
    }
};

/**
 * POST /api/emails/:id/reply
 * Reply to an email
 */
export const reply = async (req, res) => {
    try {
        const { id } = req.params;
        const { body } = req.body;

        if (!body) {
            return res.status(400).json({
                success: false,
                message: 'Reply body is required',
            });
        }

        // Get thread ID from original message
        const originalMessage = await fetchMessageById(req.user, id);

        const result = await replyToEmail(req.user, {
            messageId: id,
            threadId: originalMessage.threadId,
            body,
        });

        res.json({
            success: true,
            message: 'Reply sent successfully',
            data: result,
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message,
        });
    }
};

/**
 * POST /api/emails/:id/forward
 * Forward an email
 */
export const forward = async (req, res) => {
    try {
        const { id } = req.params;
        const { to, body } = req.body;

        if (!to || !body) {
            return res.status(400).json({
                success: false,
                message: 'To and body are required',
            });
        }

        const result = await forwardEmail(req.user, {
            messageId: id,
            to,
            body,
        });

        res.json({
            success: true,
            message: 'Email forwarded successfully',
            data: result,
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message,
        });
    }
};

/**
 * POST /api/emails/draft
 * Save email as draft
 */
export const createDraft = async (req, res) => {
    try {
        const { to, subject, body, cc, bcc } = req.body;
        let attachments = [];

        // Handle pre-uploaded attachments
        if (req.body.attachments) {
            try {
                const parsed = typeof req.body.attachments === 'string'
                    ? JSON.parse(req.body.attachments)
                    : req.body.attachments;
                if (Array.isArray(parsed)) {
                    attachments = [...attachments, ...parsed];
                }
            } catch (e) {
                console.error('Error parsing attachments:', e);
            }
        }

        // Handle direct uploads
        if (req.files && req.files.length > 0) {
            attachments = [...attachments, ...req.files];
        }

        const result = await saveDraft(req.user, { to, subject, body, cc, bcc, attachments });

        res.json({
            success: true,
            message: 'Draft saved successfully',
            data: result,
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message,
        });
    }
};

/**
 * GET /api/emails/drafts
 * Get all drafts
 */
export const listDrafts = async (req, res) => {
    try {
        const { maxResults = 50 } = req.query;

        const drafts = await getDrafts(req.user, parseInt(maxResults));

        res.json({
            success: true,
            drafts,
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message,
        });
    }
};

/**
 * DELETE /api/emails/drafts/:id
 * Delete a draft
 */
export const removeDraft = async (req, res) => {
    try {
        const { id } = req.params;

        await deleteDraft(req.user, id);

        res.json({
            success: true,
            message: 'Draft deleted successfully',
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: error.message,
        });
    }
};
