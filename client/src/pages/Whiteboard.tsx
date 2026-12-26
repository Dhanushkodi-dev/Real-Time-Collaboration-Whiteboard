import { useState } from "react";
import { useParams, Navigate } from "react-router-dom";
import { useWhiteboardStore } from "../store/whiteboardStore";
import { useChatStore } from "../store/chatStore";
import { useSocket } from "../hooks/useSocket";
import CanvasBoard from "../components/canvas/CanvasBoard";
import Toolbar from "../components/toolbar/Toolbar";
import ChatPanel from "../components/chat/ChatPanel";
import UserList from "../components/presence/UserList";
import SaveModal from "../components/ui/SaveModal";
import AiSuggestionsPanel from "../components/ui/AiSuggestionsPanel";
import { getSocket } from "../services/socket";

export default function Whiteboard() {
  const { roomId } = useParams<{ roomId: string }>();
  const { token, isConnected } = useWhiteboardStore();
  const { unreadCount, isPanelOpen, openPanel, closePanel } = useChatStore();

  const [showSave, setShowSave] = useState(false);
  const [showAi, setShowAi] = useState(false);

  // Always call hooks first — Rules of Hooks
  useSocket(roomId ?? "");

  // Not authenticated — redirect to home
  if (!token) return <Navigate to="/" replace />;

  const handleClear = () => {
    if (!token) return;
    if (window.confirm("Clear the board for everyone?")) {
      getSocket(token).emit("board:clear");
    }
  };

  return (
    <div className="whiteboard-layout">
      {/* ── Header ── */}
      <header className="wb-header">
        <div className="wb-header-left">
          <span className="wb-logo">🎨 CollabBoard</span>
          <span className="wb-room-badge">#{roomId}</span>
          <span
            className={`wb-status ${isConnected ? "wb-status--on" : "wb-status--off"}`}
          >
            {isConnected ? "● Live" : "○ Reconnecting…"}
          </span>
        </div>
        <div className="wb-header-right">
          <UserList />
          <button
            id="btn-chat-toggle"
            className={`chat-toggle-btn ${isPanelOpen ? "active" : ""}`}
            onClick={isPanelOpen ? closePanel : openPanel}
          >
            💬
            {unreadCount > 0 && (
              <span className="chat-badge">{unreadCount}</span>
            )}
          </button>
        </div>
      </header>

      {/* ── Main ── */}
      <div className="wb-body">
        <Toolbar
          onSave={() => setShowSave(true)}
          onClear={handleClear}
          onAiSuggest={() => setShowAi(true)}
        />

        {/* Scrollable canvas area */}
        <main className="canvas-area">
          <CanvasBoard />
        </main>

        {/* Sliding chat panel */}
        <ChatPanel />
      </div>

      {/* Modals */}
      {showSave && <SaveModal onClose={() => setShowSave(false)} />}
      {showAi && <AiSuggestionsPanel onClose={() => setShowAi(false)} />}
    </div>
  );
}
