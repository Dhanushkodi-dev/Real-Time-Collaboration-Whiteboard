import { redisClient } from '../services/redis';
import { User, Room } from '../types';

// In-process room map (primary for single instance)
// Redis layer syncs presence for multi-instance deployments
const rooms = new Map<string, Room>();

// Cursor colour palette – each user in a room gets a unique one
const CURSOR_COLORS = [
    '#FF6B6B', '#4ECDC4', '#45B7D1', '#96CEB4',
    '#FFEAA7', '#DDA0DD', '#98D8C8', '#F7DC6F',
    '#FFA07A', '#87CEEB', '#98FB98', '#FFB6C1'
];

export function getOrCreateRoom(roomId: string): Room {
    if (!rooms.has(roomId)) {
        rooms.set(roomId, {
            id: roomId,
            users: new Map(),
            boardSnapshot: null,
            createdAt: Date.now()
        });
    }
    return rooms.get(roomId)!;
}

export function addUserToRoom(roomId: string, user: User): void {
    const room = getOrCreateRoom(roomId);
    const usedColors = new Set([...room.users.values()].map((u) => u.color));
    user.color = CURSOR_COLORS.find((c) => !usedColors.has(c)) ?? CURSOR_COLORS[0];
    room.users.set(user.id, user);
    // Persist to Redis for cross-instance awareness (best-effort)
    redisClient
        .hSet(`room:${roomId}:users`, user.id, JSON.stringify(user))
        .catch(() => { });
}

export function removeUserFromRoom(roomId: string, userId: string): void {
    const room = rooms.get(roomId);
    if (!room) return;
    room.users.delete(userId);
    redisClient.hDel(`room:${roomId}:users`, userId).catch(() => { });

    // Schedule cleanup of empty rooms
    if (room.users.size === 0) {
        setTimeout(() => {
            if ((rooms.get(roomId)?.users.size ?? 0) === 0) {
                rooms.delete(roomId);
                redisClient.del(`room:${roomId}:users`).catch(() => { });
            }
        }, 30_000);
    }
}

export function getRoomUsers(roomId: string): User[] {
    return Array.from(rooms.get(roomId)?.users.values() ?? []);
}

export function getRoomUserCount(roomId: string): number {
    return rooms.get(roomId)?.users.size ?? 0;
}

export function updateBoardSnapshot(roomId: string, snapshot: string): void {
    const room = rooms.get(roomId);
    if (room) room.boardSnapshot = snapshot;
    // Cache in Redis with 24-hour TTL for cross-instance snapshot delivery
    redisClient.set(`room:${roomId}:snapshot`, snapshot, { EX: 86_400 }).catch(() => { });
}

export function getBoardSnapshot(roomId: string): string | null {
    return rooms.get(roomId)?.boardSnapshot ?? null;
}
