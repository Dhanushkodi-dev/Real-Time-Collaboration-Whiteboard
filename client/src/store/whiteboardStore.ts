import { create } from 'zustand';
import type { User, DrawTool } from '../types';

interface WhiteboardState {
    // Auth
    token: string | null;
    myName: string;
    // Room
    roomId: string | null;
    isConnected: boolean;
    // Users / presence
    users: User[];
    // Drawing tool state
    tool: DrawTool;
    color: string;
    lineWidth: number;
    // Actions
    setToken: (token: string, name: string) => void;
    setRoomId: (id: string) => void;
    setConnected: (v: boolean) => void;
    setUsers: (users: User[]) => void;
    addUser: (user: User) => void;
    removeUser: (userId: string) => void;
    updateCursor: (userId: string, x: number, y: number) => void;
    hideCursor: (userId: string) => void;
    setTool: (tool: DrawTool) => void;
    setColor: (color: string) => void;
    setLineWidth: (w: number) => void;
}

export const useWhiteboardStore = create<WhiteboardState>((set) => ({
    token: null,
    myName: '',
    roomId: null,
    isConnected: false,
    users: [],
    tool: 'pen',
    color: '#1a1a2e',
    lineWidth: 4,

    setToken: (token, myName) => set({ token, myName }),
    setRoomId: (roomId) => set({ roomId }),
    setConnected: (isConnected) => set({ isConnected }),
    setUsers: (users) => set({ users }),
    addUser: (user) =>
        set((s) => ({ users: [...s.users.filter((u) => u.id !== user.id), user] })),
    removeUser: (userId) =>
        set((s) => ({ users: s.users.filter((u) => u.id !== userId) })),
    updateCursor: (userId, x, y) =>
        set((s) => ({
            users: s.users.map((u) =>
                u.id === userId ? { ...u, cursor: { x, y } } : u
            )
        })),
    hideCursor: (userId) =>
        set((s) => ({
            users: s.users.map((u) =>
                u.id === userId ? { ...u, cursor: undefined } : u
            )
        })),
    setTool: (tool) => set({ tool }),
    setColor: (color) => set({ color }),
    setLineWidth: (lineWidth) => set({ lineWidth })
}));
