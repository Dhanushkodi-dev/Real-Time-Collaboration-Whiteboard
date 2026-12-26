import { useEffect, useRef } from 'react';
import { getSocket } from '../services/socket';
import { useWhiteboardStore } from '../store/whiteboardStore';
import { useChatStore } from '../store/chatStore';
import type { ChatMessage, DrawEvent, RoomState, User } from '../types';

/**
 * useSocket: wires up all global Socket.io event listeners for a given room.
 * Call once at the Whiteboard page level.
 */
export function useSocket(roomId: string) {
    const {
        setConnected, setUsers, addUser, removeUser,
        updateCursor, hideCursor, token
    } = useWhiteboardStore();
    const { addMessage, setMessages } = useChatStore();

    useEffect(() => {
        if (!token) return;
        const socket = getSocket(token);

        socket.emit('room:join', { roomId });

        socket.on('connect', () => setConnected(true));
        socket.on('disconnect', () => setConnected(false));
        socket.on('reconnect', () => socket.emit('room:join', { roomId }));

        socket.on('room:state', ({ users }: RoomState) => setUsers(users));
        socket.on('user:joined', ({ user }: { user: User }) => addUser(user));
        socket.on('user:left', ({ userId }: { userId: string }) => removeUser(userId));

        socket.on('cursor:update', ({ userId, x, y }: { userId: string; x: number; y: number }) =>
            updateCursor(userId, x, y)
        );
        socket.on('cursor:hide', ({ userId }: { userId: string }) => hideCursor(userId));

        socket.on('chat:message', (msg: ChatMessage) => addMessage(msg));
        socket.on('chat:history', (msgs: ChatMessage[]) => setMessages(msgs));

        return () => {
            socket.off('connect');
            socket.off('disconnect');
            socket.off('reconnect');
            socket.off('room:state');
            socket.off('user:joined');
            socket.off('user:left');
            socket.off('cursor:update');
            socket.off('cursor:hide');
            socket.off('chat:message');
            socket.off('chat:history');
        };
    }, [roomId, token]);
}

/**
 * useDrawEvents: returns a ref to the canvas context and
 * a function to apply incoming remote draw events onto the canvas.
 */
export function useRemoteDrawing(
    ctxRef: React.MutableRefObject<CanvasRenderingContext2D | null>,
    token: string | null
) {
    const remotePaths = useRef(new Map<string, boolean>());

    useEffect(() => {
        if (!token) return;
        const socket = getSocket(token);

        const handleDrawEvent = (event: DrawEvent & { userId: string }) => {
            const ctx = ctxRef.current;
            if (!ctx) return;

            const started = remotePaths.current.get(event.userId) ?? false;
            ctx.strokeStyle = event.color;
            ctx.lineWidth = event.lineWidth;
            ctx.lineCap = 'round';
            ctx.lineJoin = 'round';
            ctx.globalCompositeOperation =
                event.tool === 'eraser' ? 'destination-out' : 'source-over';

            if (event.type === 'start') {
                ctx.beginPath();
                ctx.moveTo(event.x, event.y);
                remotePaths.current.set(event.userId, true);
            } else if (event.type === 'move' && started) {
                ctx.lineTo(event.x, event.y);
                ctx.stroke();
            } else if (event.type === 'end') {
                ctx.closePath();
                remotePaths.current.set(event.userId, false);
            }
        };

        const handleClear = () => {
            const ctx = ctxRef.current;
            if (!ctx) return;
            ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
        };

        socket.on('draw:event', handleDrawEvent);
        socket.on('board:clear', handleClear);

        return () => {
            socket.off('draw:event', handleDrawEvent);
            socket.off('board:clear', handleClear);
        };
    }, [token]);
}
