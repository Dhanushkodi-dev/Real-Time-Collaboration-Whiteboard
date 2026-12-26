import { useEffect } from "react";
import { throttle } from "lodash-es";
import { useWhiteboardStore } from "../../store/whiteboardStore";
import { getSocket } from "../../services/socket";

export default function CursorLayer() {
  const { users, token } = useWhiteboardStore();

  useEffect(() => {
    if (!token) return;
    const socket = getSocket(token);

    const onMouseMove = throttle((e: MouseEvent) => {
      socket.emit("cursor:move", { x: e.clientX, y: e.clientY });
    }, 50);

    const onMouseLeave = () => socket.emit("cursor:leave");

    window.addEventListener("mousemove", onMouseMove);
    window.addEventListener("mouseleave", onMouseLeave);
    return () => {
      window.removeEventListener("mousemove", onMouseMove);
      window.removeEventListener("mouseleave", onMouseLeave);
    };
  }, [token]);

  return (
    <svg className="cursor-layer" aria-hidden="true">
      {users.map((user) =>
        user.cursor ? (
          <g
            key={user.id}
            transform={`translate(${user.cursor.x}, ${user.cursor.y})`}
            className="cursor-group"
          >
            {/* Arrow path */}
            <path
              d="M0 0 L0 18 L5 13 L9 22 L12 21 L8 12 L14 12Z"
              fill={user.color}
              stroke="white"
              strokeWidth="1.5"
            />
            {/* Name label */}
            <rect
              x="16"
              y="2"
              rx="5"
              ry="5"
              width={user.name.length * 7.5 + 12}
              height="22"
              fill={user.color}
            />
            <text
              x="22"
              y="17"
              fill="white"
              fontSize="12"
              fontFamily="Inter, sans-serif"
              fontWeight="600"
            >
              {user.name}
            </text>
          </g>
        ) : null,
      )}
    </svg>
  );
}
