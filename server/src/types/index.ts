// ─── Shared Types ────────────────────────────────────────────────────────────

export interface User {
    id: string;         // socket.id
    name: string;
    color: string;      // Assigned cursor colour (unique within room)
    cursor: { x: number; y: number };
    joinedAt: number;
}

export interface Room {
    id: string;
    users: Map<string, User>;
    boardSnapshot: string | null; // base64/webp canvas snapshot
    createdAt: number;
}

export type DrawTool = 'pen' | 'eraser' | 'line' | 'rect' | 'circle';

export interface DrawEvent {
    type: 'start' | 'move' | 'end';
    x: number;
    y: number;
    tool: DrawTool;
    color: string;
    lineWidth: number;
}

export interface ChatMessage {
    id: string;
    userId: string;
    userName: string;
    content: string;
    timestamp: number;
}

export interface SavedBoard {
    id: string;
    roomId: string;
    name: string;
    snapshot: string;
    createdBy: string;
    createdAt: Date;
}

// JWT payload shape
export interface JwtPayload {
    sub: string;   // user id
    name: string;
    iat?: number;
    exp?: number;
}
