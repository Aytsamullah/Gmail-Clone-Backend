import express from 'express';
import {
    getInbox,
    getSent,
    getTrash,
    getMessage,
    markRead,
    markUnread,
    deleteMessage,
    restoreMessage,
    permanentDelete,
    search,
    downloadAttachment,
    send,
    reply,
    forward,
    createDraft,
    listDrafts,
    removeDraft,
    uploadAttachment,
    star,
    unstar,
    getStarred,
    summarize,
} from '../controllers/emailController.js';
import { authenticate } from '../middleware/auth.js';
import { upload } from '../middleware/multerConfig.js';

const router = express.Router();

// All routes require authentication
router.use(authenticate);

// @route   GET /api/emails/inbox
// @desc    Get inbox messages
// @access  Private
router.get('/inbox', getInbox);

// @route   GET /api/emails/sent
// @desc    Get sent messages
// @access  Private
router.get('/sent', getSent);

// @route   GET /api/emails/starred
// @desc    Get starred messages
// @access  Private
router.get('/starred', getStarred);

// @route   GET /api/emails/search
// @desc    Search messages
// @access  Private
router.get('/search', search);

// @route   GET /api/emails/trash
// @desc    Get trashed messages
// @access  Private
router.get('/trash', getTrash);

// @route   GET /api/emails/drafts
// @desc    Get all drafts
// @access  Private
router.get('/drafts', listDrafts);

// @route   POST /api/emails/send
// @desc    Send a new email
// @access  Private
router.post('/send', upload.array('attachments', 10), send);

// @route   POST /api/emails/upload
// @desc    Upload a temporary attachment
// @access  Private
router.post('/upload', upload.single('file'), uploadAttachment);

// @route   POST /api/emails/draft
// @desc    Save email as draft
// @access  Private
router.post('/draft', upload.array('attachments', 10), createDraft);

// @route   GET /api/emails/:id
// @desc    Get single message
// @access  Private
router.get('/:id', getMessage);

// @route   POST /api/emails/:id/reply
// @desc    Reply to an email
// @access  Private
router.post('/:id/reply', reply);

// @route   POST /api/emails/:id/forward
// @desc    Forward an email
// @access  Private
router.post('/:id/forward', forward);

// @route   PATCH /api/emails/:id/read
// @desc    Mark message as read
// @access  Private
router.patch('/:id/read', markRead);

// @route   PATCH /api/emails/:id/unread
// @desc    Mark message as unread
// @access  Private
router.patch('/:id/unread', markUnread);

// @route   PATCH /api/emails/:id/star
// @desc    Star a message
// @access  Private
router.patch('/:id/star', star);

// @route   PATCH /api/emails/:id/unstar
// @desc    Unstar a message
// @access  Private
// @route   PATCH /api/emails/:id/unstar
// @desc    Unstar a message
// @access  Private
router.patch('/:id/unstar', unstar);

// @route   POST /api/emails/:id/summarize
// @desc    Summarize an email
// @access  Private
router.post('/:id/summarize', summarize);

// @route   DELETE /api/emails/:id
// @desc    Move message to trash
// @access  Private
router.delete('/:id', deleteMessage);

// @route   POST /api/emails/:id/untrash
// @desc    Restore message from trash
// @access  Private
router.post('/:id/untrash', restoreMessage);

// @route   DELETE /api/emails/:id/permanent
// @desc    Permanently delete a message
// @access  Private
router.delete('/:id/permanent', permanentDelete);

// @route   DELETE /api/emails/drafts/:id
// @desc    Delete a draft
// @access  Private
router.delete('/drafts/:id', removeDraft);

// @route   GET /api/emails/:messageId/attachments/:attachmentId
// @desc    Download attachment
// @access  Private
router.get('/:messageId/attachments/:attachmentId', downloadAttachment);

export default router;
