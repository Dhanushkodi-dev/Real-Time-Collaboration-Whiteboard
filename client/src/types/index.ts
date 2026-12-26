// ─── Shared Client Types ─────────────────────────────────────────────────────

export interface User {
    id: string;
    name: string;
    color: string;
    cursor?: { x: number; y: number };
    joinedAt: number;
}

export type DrawTool = 'pen' | 'eraser' | 'line' | 'rect' | 'circle';

export interface DrawEvent {
    type: 'start' | 'move' | 'end';
    x: number;
    y: number;
    tool: DrawTool;
    color: string;
    lineWidth: number;
    userId?: string;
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
    createdAt: string;
}

export interface RoomState {
    roomId: string;
    users: User[];
}
