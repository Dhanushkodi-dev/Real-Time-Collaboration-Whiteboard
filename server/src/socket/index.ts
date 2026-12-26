import { Server } from 'socket.io';
import { Server as HttpServer } from 'http';
import { createAdapter } from '@socket.io/redis-adapter';
import { redisPubClient, redisSubClient } from '../services/redis';
import { verifyJwt } from '../middleware/auth';
import {
    addUserToRoom,
    removeUserFromRoom,
    getOrCreateRoom,
    getRoomUsers,
    getRoomUserCount
} from './roomManager';
import { registerDrawHandler } from './handlers/drawHandler';
import { registerCursorHandler } from './handlers/cursorHandler';
import { registerChatHandler } from './handlers/chatHandler';
import { registerBoardHandler } from './handlers/boardHandler';
import { boardService } from '../services/database';

const ROOM_MAX_USERS = parseInt(process.env.ROOM_MAX_USERS ?? '50', 10);

export function initializeSocket(httpServer: HttpServer): Server {
    const io = new Server(httpServer, {
        cors: {
            origin: process.env.CLIENT_URL || 'http://localhost:3000',
            methods: ['GET', 'POST'],
            credentials: true
        },
        // Use Redis adapter so events are shared across multiple Node instances
        adapter: createAdapter(redisPubClient, redisSubClient),
        // Prefer WebSocket; fall back to polling only if needed
        transports: ['websocket', 'polling'],
        pingTimeout: 20_000,
        pingInterval: 15_000
    });

    // ── Authentication middleware ──────────────────────────────────────────────
    io.use((socket, next) => {
        const token = socket.handshake.auth?.token as string | undefined;
        if (!token) return next(new Error('AUTH_REQUIRED'));
        try {
            const payload = verifyJwt(token);
            socket.data.userId = payload.sub;
            socket.data.userName = payload.name;
            next();
        } catch {
            next(new Error('INVALID_TOKEN'));
        }
    });

    // ── Connection ─────────────────────────────────────────────────────────────
    io.on('connection', (socket) => {
        console.log(`[socket] connected: ${socket.id} (${socket.data.userName})`);

        // Join room
        socket.on('room:join', async ({ roomId }: { roomId: string }) => {
            if (typeof roomId !== 'string' || roomId.length > 64) {
                socket.emit('error', { code: 'INVALID_ROOM_ID' });
                return;
            }

            // Enforce room capacity
            if (getRoomUserCount(roomId) >= ROOM_MAX_USERS) {
                socket.emit('error', { code: 'ROOM_FULL' });
                return;
            }

            const room = getOrCreateRoom(roomId);
            const user = {
                id: socket.id,
                name: (socket.data.userName as string) || `Guest-${socket.id.slice(0, 4)}`,
                color: '',
                cursor: { x: 0, y: 0 },
                joinedAt: Date.now()
            };

            addUserToRoom(roomId, user);
            await socket.join(roomId);
            socket.data.roomId = roomId;

            // Replay existing board state to the new joiner
            if (room.boardSnapshot) {
                socket.emit('board:snapshot', { snapshot: room.boardSnapshot });
            }

            // Send recent chat history
            const history = await boardService.getMessages(roomId, 50).catch(() => []);
            if (history.length) socket.emit('chat:history', history);

            // Tell everyone else a new user has joined
            socket.to(roomId).emit('user:joined', { user });

            // Send room users list to the new joiner only
            socket.emit('room:state', {
                roomId,
                users: getRoomUsers(roomId)
            });
        });

        // Register domain-specific handlers
        registerDrawHandler(io, socket);
        registerCursorHandler(io, socket);
        registerChatHandler(io, socket);
        registerBoardHandler(io, socket);

        // Disconnect
        socket.on('disconnect', (reason) => {
            console.log(`[socket] disconnected: ${socket.id} — ${reason}`);
            const roomId = socket.data.roomId as string | undefined;
            if (!roomId) return;
            removeUserFromRoom(roomId, socket.id);
            socket.to(roomId).emit('user:left', { userId: socket.id });
        });
    });

    return io;
}
