import { getGmailClient } from './googleAuth.js';

/**
 * Parse email headers to extract key information
 */
const parseHeaders = (headers) => {
    const result = {};
    headers.forEach((header) => {
        const name = header.name.toLowerCase();
        if (['from', 'to', 'subject', 'date', 'cc', 'bcc'].includes(name)) {
            result[name] = header.value;
        }
    });
    return result;
};

/**
 * Decode base64 email body
 */
const decodeBody = (encodedBody) => {
    if (!encodedBody) return '';

    try {
        // Replace URL-safe characters
        const base64 = encodedBody.replace(/-/g, '+').replace(/_/g, '/');
        return Buffer.from(base64, 'base64').toString('utf-8');
    } catch (error) {
        console.error('Error decoding body:', error);
        return '';
    }
};

/**
 * Extract email body from message parts
 */
const extractBody = (payload) => {
    let textBody = '';
    let htmlBody = '';

    const findBody = (part) => {
        if (part.mimeType === 'text/plain' && part.body?.data) {
            textBody = decodeBody(part.body.data);
        } else if (part.mimeType === 'text/html' && part.body?.data) {
            htmlBody = decodeBody(part.body.data);
        }

        // Recursively search in parts
        if (part.parts) {
            part.parts.forEach(findBody);
        }
    };

    findBody(payload);

    return {
        text: textBody,
        html: htmlBody,
    };
};

/**
 * Extract attachments info from message
 */
const extractAttachments = (payload) => {
    const attachments = [];

    const findAttachments = (part) => {
        if (part.filename && part.body?.attachmentId) {
            attachments.push({
                filename: part.filename,
                mimeType: part.mimeType,
                size: part.body.size,
                attachmentId: part.body.attachmentId,
            });
        }

        if (part.parts) {
            part.parts.forEach(findAttachments);
        }
    };

    findAttachments(payload);
    return attachments;
};

/**
 * Fetch list of messages (inbox, sent, etc.)
 */
export const fetchMessages = async (user, labelIds = ['INBOX'], maxResults = 50, pageToken = null) => {
    try {
        const gmail = getGmailClient(user.accessToken, user.refreshToken);

        const response = await gmail.users.messages.list({
            userId: 'me',
            labelIds,
            maxResults,
            pageToken,
        });

        return {
            messages: response.data.messages || [],
            nextPageToken: response.data.nextPageToken,
            resultSizeEstimate: response.data.resultSizeEstimate,
        };
    } catch (error) {
        throw new Error(`Failed to fetch messages: ${error.message}`);
    }
};

/**
 * Fetch full message details by ID
 */
export const fetchMessageById = async (user, messageId) => {
    try {
        const gmail = getGmailClient(user.accessToken, user.refreshToken);

        const response = await gmail.users.messages.get({
            userId: 'me',
            id: messageId,
            format: 'full',
        });

        const message = response.data;
        const headers = parseHeaders(message.payload.headers);
        const body = extractBody(message.payload);
        const attachments = extractAttachments(message.payload);

        return {
            id: message.id,
            threadId: message.threadId,
            labelIds: message.labelIds,
            snippet: message.snippet,
            internalDate: message.internalDate,
            from: headers.from,
            to: headers.to,
            subject: headers.subject,
            date: headers.date,
            cc: headers.cc,
            bcc: headers.bcc,
            body: body.html || body.text,
            bodyText: body.text,
            bodyHtml: body.html,
            attachments,
            isUnread: message.labelIds?.includes('UNREAD'),
            isStarred: message.labelIds?.includes('STARRED'),
        };
    } catch (error) {
        throw new Error(`Failed to fetch message ${messageId}: ${error.message}`);
    }
};

/**
 * Mark message as read
 */
export const markAsRead = async (user, messageId) => {
    try {
        const gmail = getGmailClient(user.accessToken, user.refreshToken);

        await gmail.users.messages.modify({
            userId: 'me',
            id: messageId,
            requestBody: {
                removeLabelIds: ['UNREAD'],
            },
        });

        return true;
    } catch (error) {
        throw new Error(`Failed to mark message as read: ${error.message}`);
    }
};

/**
 * Mark message as unread
 */
export const markAsUnread = async (user, messageId) => {
    try {
        const gmail = getGmailClient(user.accessToken, user.refreshToken);

        await gmail.users.messages.modify({
            userId: 'me',
            id: messageId,
            requestBody: {
                addLabelIds: ['UNREAD'],
            },
        });

        return true;
    } catch (error) {
        throw new Error(`Failed to mark message as unread: ${error.message}`);
    }
};

/**
 * Star a message
 */
export const starMessage = async (user, messageId) => {
    try {
        const gmail = getGmailClient(user.accessToken, user.refreshToken);

        await gmail.users.messages.modify({
            userId: 'me',
            id: messageId,
            requestBody: {
                addLabelIds: ['STARRED'],
            },
        });

        return true;
    } catch (error) {
        throw new Error(`Failed to star message: ${error.message}`);
    }
};

/**
 * Unstar a message
 */
export const unstarMessage = async (user, messageId) => {
    try {
        const gmail = getGmailClient(user.accessToken, user.refreshToken);

        await gmail.users.messages.modify({
            userId: 'me',
            id: messageId,
            requestBody: {
                removeLabelIds: ['STARRED'],
            },
        });

        return true;
    } catch (error) {
        throw new Error(`Failed to unstar message: ${error.message}`);
    }
};

/**
 * Mark message as trash (Move to trash)
 */
export const trashMessage = async (user, messageId) => {
    try {
        const gmail = getGmailClient(user.accessToken, user.refreshToken);

        await gmail.users.messages.trash({
            userId: 'me',
            id: messageId,
        });

        return true;
    } catch (error) {
        throw new Error(`Failed to trash message: ${error.message}`);
    }
};

/**
 * Restore message from trash
 */
export const untrashMessage = async (user, messageId) => {
    try {
        const gmail = getGmailClient(user.accessToken, user.refreshToken);

        await gmail.users.messages.untrash({
            userId: 'me',
            id: messageId,
        });

        return true;
    } catch (error) {
        throw new Error(`Failed to restore message from trash: ${error.message}`);
    }
};

/**
 * Permanently delete a message
 */
export const permanentlyDeleteMessage = async (user, messageId) => {
    try {
        const gmail = getGmailClient(user.accessToken, user.refreshToken);

        await gmail.users.messages.delete({
            userId: 'me',
            id: messageId,
        });

        return true;
    } catch (error) {
        throw new Error(`Failed to permanently delete message: ${error.message}`);
    }
};

/**
 * Search messages by query
 */
export const searchMessages = async (user, query, maxResults = 50) => {
    try {
        const gmail = getGmailClient(user.accessToken, user.refreshToken);

        const response = await gmail.users.messages.list({
            userId: 'me',
            q: query,
            maxResults,
        });

        return response.data.messages || [];
    } catch (error) {
        throw new Error(`Failed to search messages: ${error.message}`);
    }
};

/**
 * Get attachment data
 */
export const getAttachment = async (user, messageId, attachmentId) => {
    try {
        const gmail = getGmailClient(user.accessToken, user.refreshToken);

        const response = await gmail.users.messages.attachments.get({
            userId: 'me',
            messageId,
            id: attachmentId,
        });

        return response.data.data; // Base64 encoded data
    } catch (error) {
        throw new Error(`Failed to get attachment: ${error.message}`);
    }
};
