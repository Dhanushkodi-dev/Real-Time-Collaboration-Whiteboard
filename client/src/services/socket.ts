import { io, Socket } from 'socket.io-client';

let socket: Socket | null = null;

/**
 * Returns the singleton Socket.io instance.
 * Creates it on first call using the provided JWT token.
 */
export function getSocket(token: string): Socket {
    if (!socket) {
        socket = io(import.meta.env.VITE_SERVER_URL as string, {
            auth: { token },
            transports: ['websocket'],
            reconnectionAttempts: 8,
            reconnectionDelay: 1000,
            reconnectionDelayMax: 5000
        });

        socket.on('connect', () =>
            console.log('[socket] connected:', socket?.id)
        );
        socket.on('connect_error', (err) =>
            console.error('[socket] connection error:', err.message)
        );
    }
    return socket;
}

export function disconnectSocket(): void {
    socket?.disconnect();
    socket = null;
}
