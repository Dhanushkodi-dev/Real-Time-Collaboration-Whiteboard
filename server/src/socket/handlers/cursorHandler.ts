import { Server, Socket } from 'socket.io';

// Cursor updates are very high-frequency. We throttle server-side to
// protect other clients from being flooded by a single fast mouse.
const THROTTLE_MS = 50; // max 20 cursor updates/sec per user

export function registerCursorHandler(_io: Server, socket: Socket): void {
    let lastEmit = 0;

    socket.on('cursor:move', ({ x, y }: { x: number; y: number }) => {
        const now = Date.now();
        if (now - lastEmit < THROTTLE_MS) return;
        lastEmit = now;

        const roomId = socket.data.roomId as string | undefined;
        if (!roomId) return;

        if (typeof x !== 'number' || typeof y !== 'number') return;

        socket.to(roomId).emit('cursor:update', {
            userId: socket.id,
            x,
            y
        });
    });

    // When mouse leaves the client window, hide this user's cursor for others
    socket.on('cursor:leave', () => {
        const roomId = socket.data.roomId as string | undefined;
        if (!roomId) return;
        socket.to(roomId).emit('cursor:hide', { userId: socket.id });
    });
}
