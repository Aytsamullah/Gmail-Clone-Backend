import { getGmailClient } from './googleAuth.js';
import { config } from '../config/config.js';
import fs from 'fs';

/**
 * Create email message in MIME format
 */
const createMimeMessage = ({ to, from, subject, body, cc, bcc, inReplyTo, references, attachments = [] }) => {
    const lines = [];

    lines.push(`From: ${from}`);
    lines.push(`To: ${to}`);

    if (cc) {
        lines.push(`Cc: ${cc}`);
    }

    if (bcc) {
        lines.push(`Bcc: ${bcc}`);
    }

    lines.push(`Subject: ${subject}`);

    if (inReplyTo) {
        lines.push(`In-Reply-To: ${inReplyTo}`);
    }

    if (references) {
        lines.push(`References: ${references}`);
    }

    lines.push('MIME-Version: 1.0');

    // If there are attachments, use multipart/mixed
    if (attachments && attachments.length > 0) {
        const boundary = '----=_Part_' + Date.now() + '_' + Math.random().toString(36).substring(7);
        lines.push(`Content-Type: multipart/mixed; boundary="${boundary}"`);
        lines.push('');

        // HTML body part
        lines.push(`--${boundary}`);
        lines.push('Content-Type: text/html; charset=utf-8');
        lines.push('Content-Transfer-Encoding: 7bit');
        lines.push('');
        lines.push(body);
        lines.push('');

        // Attachment parts
        attachments.forEach((attachment) => {
            lines.push(`--${boundary}`);
            lines.push(`Content-Type: ${attachment.mimetype}; name="${attachment.originalname}"`);
            lines.push('Content-Transfer-Encoding: base64');
            lines.push(`Content-Disposition: attachment; filename="${attachment.originalname}"`);
            lines.push('');

            // Convert buffer or file path to base64 and split into 76-character lines (MIME standard)
            let base64Data;
            if (attachment.path) {
                // Read from disk
                try {
                    const fileBuffer = fs.readFileSync(attachment.path);
                    base64Data = fileBuffer.toString('base64');
                    // Optional: Delete temp file after reading? 
                    // Better to delete regularly via cron or after successful send, 
                    // but for now we keep it simple.
                } catch (err) {
                    console.error('Error reading attachment file:', err);
                    base64Data = '';
                }
            } else if (attachment.buffer) {
                // Buffer from memory (fallback)
                base64Data = attachment.buffer.toString('base64');
            } else {
                base64Data = '';
            }

            const lines64 = base64Data.match(/.{1,76}/g) || [];
            // lines.push(...lines64); // Causes stack overflow for large files
            for (const line of lines64) {
                lines.push(line);
            }
            lines.push('');
        });

        // End boundary
        lines.push(`--${boundary}--`);
    } else {
        // Simple HTML email without attachments
        lines.push('Content-Type: text/html; charset=utf-8');
        lines.push('');
        lines.push(body);
    }

    const email = lines.join('\r\n');

    // Encode in base64
    const encodedEmail = Buffer.from(email)
        .toString('base64')
        .replace(/\+/g, '-')
        .replace(/\//g, '_')
        .replace(/=+$/, '');

    return encodedEmail;
};

/**
 * Send a new email
 */
export const sendEmail = async (user, { to, subject, body, cc, bcc, attachments }) => {
    try {
        const gmail = getGmailClient(user.accessToken, user.refreshToken);

        const mimeMessage = createMimeMessage({
            from: user.email,
            to,
            subject,
            body,
            cc,
            bcc,
            attachments,
        });

        console.log(`Prepared MIME message. Length: ${mimeMessage.length} bytes (~${(mimeMessage.length / 1024 / 1024).toFixed(2)} MB)`);

        const response = await gmail.users.messages.send({
            userId: 'me',
            requestBody: {
                raw: mimeMessage,
            },
        });


        return {
            id: response.data.id,
            threadId: response.data.threadId,
            labelIds: response.data.labelIds,
        };
    } catch (error) {
        console.error('Gmail API Send Error:', error);
        if (error.response) {
            console.error('Error Response Data:', JSON.stringify(error.response.data, null, 2));
        }
        throw new Error(`Failed to send email: ${error.message}`);
    }
};

/**
 * Reply to an email
 */
export const replyToEmail = async (user, { messageId, threadId, body }) => {
    try {
        const gmail = getGmailClient(user.accessToken, user.refreshToken);

        // First, get the original message to extract headers
        const originalMessage = await gmail.users.messages.get({
            userId: 'me',
            id: messageId,
            format: 'metadata',
            metadataHeaders: ['From', 'To', 'Subject', 'Message-ID'],
        });

        const headers = originalMessage.data.payload.headers;
        const fromHeader = headers.find(h => h.name === 'From')?.value;
        const subjectHeader = headers.find(h => h.name === 'Subject')?.value;
        const messageIdHeader = headers.find(h => h.name === 'Message-ID')?.value;

        // Extract email from "Name <email>" format
        const toEmail = fromHeader.match(/<(.+)>/) ? fromHeader.match(/<(.+)>/)[1] : fromHeader;

        // Add "Re:" if not already present
        const replySubject = subjectHeader.startsWith('Re:') ? subjectHeader : `Re: ${subjectHeader}`;

        const mimeMessage = createMimeMessage({
            from: user.email,
            to: toEmail,
            subject: replySubject,
            body,
            inReplyTo: messageIdHeader,
            references: messageIdHeader,
        });

        const response = await gmail.users.messages.send({
            userId: 'me',
            requestBody: {
                raw: mimeMessage,
                threadId: threadId,
            },
        });

        return {
            id: response.data.id,
            threadId: response.data.threadId,
        };
    } catch (error) {
        throw new Error(`Failed to reply to email: ${error.message}`);
    }
};

/**
 * Forward an email
 */
export const forwardEmail = async (user, { messageId, to, body }) => {
    try {
        const gmail = getGmailClient(user.accessToken, user.refreshToken);

        // Get the original message
        const originalMessage = await gmail.users.messages.get({
            userId: 'me',
            id: messageId,
            format: 'full',
        });

        const headers = originalMessage.data.payload.headers;
        const subjectHeader = headers.find(h => h.name === 'Subject')?.value;

        // Add "Fwd:" prefix
        const forwardSubject = subjectHeader.startsWith('Fwd:') ? subjectHeader : `Fwd: ${subjectHeader}`;

        const mimeMessage = createMimeMessage({
            from: user.email,
            to,
            subject: forwardSubject,
            body,
        });

        const response = await gmail.users.messages.send({
            userId: 'me',
            requestBody: {
                raw: mimeMessage,
            },
        });

        return {
            id: response.data.id,
            threadId: response.data.threadId,
        };
    } catch (error) {
        throw new Error(`Failed to forward email: ${error.message}`);
    }
};

/**
 * Save email as draft
 */
export const saveDraft = async (user, { to, subject, body, cc, bcc, attachments }) => {
    try {
        const gmail = getGmailClient(user.accessToken, user.refreshToken);

        const mimeMessage = createMimeMessage({
            from: user.email,
            to,
            subject,
            body,
            cc,
            bcc,
            attachments,
        });

        const response = await gmail.users.drafts.create({
            userId: 'me',
            requestBody: {
                message: {
                    raw: mimeMessage,
                },
            },
        });

        return {
            id: response.data.id,
            message: response.data.message,
        };
    } catch (error) {
        throw new Error(`Failed to save draft: ${error.message}`);
    }
};

/**
 * Get all drafts
 */
export const getDrafts = async (user, maxResults = 50) => {
    try {
        const gmail = getGmailClient(user.accessToken, user.refreshToken);

        const response = await gmail.users.drafts.list({
            userId: 'me',
            maxResults,
        });

        return response.data.drafts || [];
    } catch (error) {
        throw new Error(`Failed to get drafts: ${error.message}`);
    }
};

/**
 * Delete a draft
 */
export const deleteDraft = async (user, draftId) => {
    try {
        const gmail = getGmailClient(user.accessToken, user.refreshToken);

        await gmail.users.drafts.delete({
            userId: 'me',
            id: draftId,
        });

        return true;
    } catch (error) {
        throw new Error(`Failed to delete draft: ${error.message}`);
    }
};
