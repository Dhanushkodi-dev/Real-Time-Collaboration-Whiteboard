import { useCallback, useRef } from 'react';
import { throttle } from 'lodash-es';
import { getSocket } from '../services/socket';
import { useWhiteboardStore } from '../store/whiteboardStore';

interface Point { x: number; y: number }

/**
 * useDrawing provides pointer event handlers for the local user's canvas.
 * All draw events are emitted to the server and rendered locally with zero
 * perceived latency (optimistic rendering).
 */
export function useDrawing(
    canvasRef: React.RefObject<HTMLCanvasElement | null>
) {
    const { tool, color, lineWidth, token } = useWhiteboardStore();
    const isDrawing = useRef(false);
    const syncThrottleRef = useRef<ReturnType<typeof setTimeout> | null>(null);

    // Throttle socket emit to 60 fps max (avoids flooding the server)
    // eslint-disable-next-line react-hooks/exhaustive-deps
    const emitDraw = useCallback(
        throttle((event: object) => {
            if (!token) return;
            getSocket(token).emit('draw:event', event);
        }, 16),
        [token]
    );

    const getPoint = (e: React.PointerEvent<HTMLCanvasElement>): Point => {
        const canvas = canvasRef.current!;
        const rect = canvas.getBoundingClientRect();
        const scaleX = canvas.width / rect.width;
        const scaleY = canvas.height / rect.height;
        return {
            x: (e.clientX - rect.left) * scaleX,
            y: (e.clientY - rect.top) * scaleY
        };
    };

    const applyStyle = (ctx: CanvasRenderingContext2D) => {
        ctx.strokeStyle = color;
        ctx.lineWidth = lineWidth;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.globalCompositeOperation =
            tool === 'eraser' ? 'destination-out' : 'source-over';
    };

    const onPointerDown = useCallback((e: React.PointerEvent<HTMLCanvasElement>) => {
        const ctx = canvasRef.current?.getContext('2d');
        if (!ctx) return;
        // Capture pointer so we get events even if mouse leaves canvas briefly
        (e.target as HTMLCanvasElement).setPointerCapture(e.pointerId);
        isDrawing.current = true;
        const p = getPoint(e);
        applyStyle(ctx);
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        emitDraw({ type: 'start', ...p, tool, color, lineWidth });
    }, [tool, color, lineWidth, emitDraw]);

    const onPointerMove = useCallback((e: React.PointerEvent<HTMLCanvasElement>) => {
        if (!isDrawing.current) return;
        const ctx = canvasRef.current?.getContext('2d');
        if (!ctx) return;
        const p = getPoint(e);
        applyStyle(ctx);
        ctx.lineTo(p.x, p.y);
        ctx.stroke();
        emitDraw({ type: 'move', ...p, tool, color, lineWidth });
    }, [tool, color, lineWidth, emitDraw]);

    const onPointerUp = useCallback(() => {
        if (!isDrawing.current) return;
        isDrawing.current = false;
        canvasRef.current?.getContext('2d')?.closePath();
        if (token) {
            getSocket(token).emit('draw:event', { type: 'end', x: 0, y: 0, tool, color, lineWidth });
        }

        // Debounce the board sync — don't send on every pointer-up, wait 500 ms
        if (syncThrottleRef.current) clearTimeout(syncThrottleRef.current);
        syncThrottleRef.current = setTimeout(() => {
            const snapshot = canvasRef.current?.toDataURL('image/webp', 0.7);
            if (snapshot && token) {
                getSocket(token).emit('board:sync', { snapshot });
            }
        }, 500);
    }, [tool, color, lineWidth, token]);

    const onPointerLeave = useCallback(() => {
        if (!isDrawing.current) return;
        onPointerUp();
        if (token) getSocket(token).emit('cursor:leave');
    }, [onPointerUp, token]);

    return { onPointerDown, onPointerMove, onPointerUp, onPointerLeave };
}
