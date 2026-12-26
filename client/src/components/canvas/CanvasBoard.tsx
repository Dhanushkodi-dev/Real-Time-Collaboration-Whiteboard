import { useEffect, useRef } from "react";
import { useDrawing } from "../../hooks/useDrawing";
import { useRemoteDrawing } from "../../hooks/useSocket";
import { getSocket } from "../../services/socket";
import { useWhiteboardStore } from "../../store/whiteboardStore";
import CursorLayer from "./CursorLayer";

const CANVAS_WIDTH = parseInt(
  import.meta.env.VITE_MAX_CANVAS_WIDTH || "3000",
  10,
);
const CANVAS_HEIGHT = parseInt(
  import.meta.env.VITE_MAX_CANVAS_HEIGHT || "2000",
  10,
);

export default function CanvasBoard() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const ctxRef = useRef<CanvasRenderingContext2D | null>(null);
  const { token } = useWhiteboardStore();
  const { onPointerDown, onPointerMove, onPointerUp, onPointerLeave } =
    useDrawing(canvasRef);

  // Listen for remote draw events and apply them to the canvas
  useRemoteDrawing(ctxRef, token);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    // High-DPI (retina) canvas setup
    const dpr = window.devicePixelRatio || 1;
    canvas.width = CANVAS_WIDTH * dpr;
    canvas.height = CANVAS_HEIGHT * dpr;
    canvas.style.width = `${CANVAS_WIDTH}px`;
    canvas.style.height = `${CANVAS_HEIGHT}px`;

    const ctx = canvas.getContext("2d")!;
    ctx.scale(dpr, dpr);
    ctxRef.current = ctx;

    // Fill background
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

    if (!token) return;
    const socket = getSocket(token);

    // Receive board snapshot from server (for late joiners)
    const handleSnapshot = ({ snapshot }: { snapshot: string }) => {
      const img = new Image();
      img.onload = () => ctx.drawImage(img, 0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
      img.src = snapshot;
    };

    socket.on("board:snapshot", handleSnapshot);
    return () => {
      socket.off("board:snapshot", handleSnapshot);
    };
  }, [token]);

  return (
    <div className="canvas-wrapper">
      <canvas
        ref={canvasRef}
        className="drawing-canvas"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerLeave={onPointerLeave}
      />
      <CursorLayer />
    </div>
  );
}
