import { Server, Socket } from 'socket.io';
import { DrawEvent } from '../../types';

const HEX_COLOR_RE = /^#[0-9A-Fa-f]{6}$/;
const VALID_TOOLS = new Set(['pen', 'eraser', 'line', 'rect', 'circle']);
const VALID_TYPES = new Set(['start', 'move', 'end']);

function isValidDrawEvent(e: DrawEvent): boolean {
    return (
        VALID_TYPES.has(e.type) &&
        VALID_TOOLS.has(e.tool) &&
        typeof e.x === 'number' && Number.isFinite(e.x) &&
        typeof e.y === 'number' && Number.isFinite(e.y) &&
        typeof e.color === 'string' && HEX_COLOR_RE.test(e.color) &&
        typeof e.lineWidth === 'number' && e.lineWidth > 0 && e.lineWidth <= 100
    );
}

export function registerDrawHandler(io: Server, socket: Socket): void {
    socket.on('draw:event', (event: DrawEvent) => {
        const roomId = socket.data.roomId as string | undefined;
        if (!roomId) return;

        if (!isValidDrawEvent(event)) {
            socket.emit('error', { code: 'INVALID_DRAW_EVENT' });
            return;
        }

        // Broadcast to all OTHER clients in the room.
        // The sender already rendered the stroke locally for zero-lag feel.
        socket.to(roomId).emit('draw:event', {
            ...event,
            userId: socket.id
        });
    });
}
