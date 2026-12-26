import { Server, Socket } from 'socket.io';
import { v4 as uuidv4 } from 'uuid';
import { ChatMessage } from '../../types';
import { claudeService } from '../../services/claudeService';
import { boardService } from '../../services/database';

const MESSAGE_MAX_LENGTH = 500;

export function registerChatHandler(io: Server, socket: Socket): void {
    socket.on('chat:send', async ({ content }: { content: string }) => {
        const roomId = socket.data.roomId as string | undefined;
        if (!roomId) return;

        if (typeof content !== 'string') return;
        const sanitized = content.trim().slice(0, MESSAGE_MAX_LENGTH);
        if (!sanitized) return;

        // Run Claude moderation asynchronously – best-effort.
        // If Claude is slow or fails, we still deliver the message (fallback = safe).
        const isSafe = await claudeService.moderateMessage(sanitized);
        if (!isSafe) {
            socket.emit('chat:moderated', {
                reason: 'Your message was flagged and not delivered.'
            });
            return;
        }

        const message: ChatMessage = {
            id: uuidv4(),
            userId: socket.id,
            userName: socket.data.userName as string,
            content: sanitized,
            timestamp: Date.now()
        };

        // Broadcast to everyone in the room INCLUDING the sender
        io.to(roomId).emit('chat:message', message);

        // Persist to DB (fire-and-forget)
        boardService
            .saveMessage(roomId, socket.id, message.userName, sanitized)
            .catch((err) => console.error('Failed to persist chat message:', err));
    });
}
