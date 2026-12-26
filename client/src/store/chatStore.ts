import { create } from 'zustand';
import type { ChatMessage } from '../types';

interface ChatState {
    messages: ChatMessage[];
    unreadCount: number;
    isPanelOpen: boolean;
    addMessage: (msg: ChatMessage) => void;
    setMessages: (msgs: ChatMessage[]) => void;
    openPanel: () => void;
    closePanel: () => void;
    clearUnread: () => void;
}

export const useChatStore = create<ChatState>((set) => ({
    messages: [],
    unreadCount: 0,
    isPanelOpen: false,

    addMessage: (msg) =>
        set((s) => ({
            messages: [...s.messages, msg],
            unreadCount: s.isPanelOpen ? 0 : s.unreadCount + 1
        })),
    setMessages: (messages) => set({ messages }),
    openPanel: () => set({ isPanelOpen: true, unreadCount: 0 }),
    closePanel: () => set({ isPanelOpen: false }),
    clearUnread: () => set({ unreadCount: 0 })
}));
