import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useWhiteboardStore } from "../store/whiteboardStore";

const SERVER = import.meta.env.VITE_SERVER_URL as string;

export default function Home() {
  const navigate = useNavigate();
  const setToken = useWhiteboardStore((s) => s.setToken);

  const [name, setName] = useState("");
  const [roomId, setRoomId] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const [aiName, setAiName] = useState("");
  const [aiLoading, setAiLoading] = useState(false);

  const generateRoomId = () =>
    Math.random().toString(36).slice(2, 8).toUpperCase();

  const generateAiName = async () => {
    setAiLoading(true);
    try {
      const res = await fetch(`${SERVER}/api/claude/suggest-name`, {
        method: "POST",
      });
      const data = (await res.json()) as { name: string };
      setAiName(data.name);
      setRoomId(data.name.replace(/\s+/g, "-").toLowerCase());
    } catch {
      setAiName("");
    }
    setAiLoading(false);
  };

  const join = async (joinRoomId: string) => {
    if (!name.trim()) {
      setError("Please enter your name.");
      return;
    }
    if (!joinRoomId.trim()) {
      setError("Room ID is required.");
      return;
    }
    setLoading(true);
    setError("");
    try {
      const res = await fetch(`${SERVER}/api/auth/guest`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: name.trim() }),
      });
      const data = (await res.json()) as { token: string; name: string };
      setToken(data.token, data.name);
      navigate(`/room/${encodeURIComponent(joinRoomId.trim())}`);
    } catch {
      setError("Could not connect to server. Is it running?");
      setLoading(false);
    }
  };

  return (
    <div className="home-page">
      <div className="home-card">
        {/* Hero */}
        <div className="home-hero">
          <div className="home-logo">🎨</div>
          <h1 className="home-title">CollabBoard</h1>
          <p className="home-subtitle">
            Real-time collaborative whiteboard — draw, chat, and create
            together.
          </p>
        </div>

        {/* Name */}
        <div className="form-group">
          <label className="form-label" htmlFor="user-name">
            Your Name
          </label>
          <input
            id="user-name"
            className="form-input"
            placeholder="Enter your display name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            maxLength={40}
            autoFocus
          />
        </div>

        {/* Room ID + AI name */}
        <div className="form-group">
          <label className="form-label" htmlFor="room-id">
            Room ID
          </label>
          <div className="room-input-row">
            <input
              id="room-id"
              className="form-input"
              placeholder="Enter or generate a room ID"
              value={roomId}
              onChange={(e) => setRoomId(e.target.value)}
              maxLength={60}
            />
            <button
              className="btn-outline"
              onClick={() => setRoomId(generateRoomId())}
              title="Random Room ID"
            >
              🔀
            </button>
          </div>
          <button
            id="btn-ai-name"
            className="ai-name-btn"
            onClick={generateAiName}
            disabled={aiLoading}
          >
            {aiLoading ? "⏳ Generating…" : "✨ Name with AI"}
          </button>
          {aiName && (
            <p className="ai-name-preview">
              Suggested: <strong>{aiName}</strong>
            </p>
          )}
        </div>

        {error && <p className="form-error">{error}</p>}

        {/* Actions */}
        <div className="home-actions">
          <button
            id="btn-create-room"
            className="btn-primary btn-lg"
            onClick={() => join(roomId || generateRoomId())}
            disabled={loading}
          >
            {loading ? "Connecting…" : "🚀 Create / Join Room"}
          </button>
        </div>
      </div>
    </div>
  );
}
