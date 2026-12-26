import { Server, Socket } from 'socket.io';
import { updateBoardSnapshot } from '../roomManager';
import { boardService } from '../../services/database';

const SNAPSHOT_MAX_BYTES = 5 * 1024 * 1024; // 5 MB guard

export function registerBoardHandler(io: Server, socket: Socket): void {
    // Called frequently after each stroke to keep server snapshot fresh
    socket.on('board:sync', ({ snapshot }: { snapshot: string }) => {
        const roomId = socket.data.roomId as string | undefined;
        if (!roomId) return;
        if (typeof snapshot !== 'string' || snapshot.length > SNAPSHOT_MAX_BYTES) return;
        updateBoardSnapshot(roomId, snapshot);
    });

    // Explicit save – persists to PostgreSQL and notifies all room members
    socket.on('board:save', async ({ snapshot, name }: {
        snapshot: string;
        name: string;
    }) => {
        const roomId = socket.data.roomId as string | undefined;
        if (!roomId) return;
        if (typeof snapshot !== 'string' || snapshot.length > SNAPSHOT_MAX_BYTES) {
            socket.emit('error', { code: 'SNAPSHOT_TOO_LARGE' });
            return;
        }

        try {
            const saved = await boardService.saveBoard({
                roomId,
                name: (name ?? '').trim().slice(0, 100) || 'Untitled Board',
                snapshot,
                createdBy: socket.data.userId as string ?? socket.id,
                createdAt: new Date()
            });
            io.to(roomId).emit('board:saved', {
                boardId: saved.id,
                name: saved.name,
                savedAt: saved.createdAt
            });
        } catch (err) {
            console.error('Board save error:', err);
            socket.emit('error', { code: 'SAVE_FAILED' });
        }
    });

    // Undo last stroke – broadcast clear-and-redraw signal
    socket.on('board:clear', () => {
        const roomId = socket.data.roomId as string | undefined;
        if (!roomId) return;
        io.to(roomId).emit('board:clear');
        updateBoardSnapshot(roomId, '');
    });
}
