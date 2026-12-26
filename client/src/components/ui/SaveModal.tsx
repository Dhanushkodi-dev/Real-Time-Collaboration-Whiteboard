import { useState } from "react";
import { useWhiteboardStore } from "../../store/whiteboardStore";
import { getSocket } from "../../services/socket";

interface SaveModalProps {
  onClose: () => void;
}

export default function SaveModal({ onClose }: SaveModalProps) {
  const { token } = useWhiteboardStore();
  const [name, setName] = useState("");
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  const handleSave = () => {
    if (!token) return;
    setSaving(true);

    // Export from canvas element
    const canvas = document.querySelector<HTMLCanvasElement>(".drawing-canvas");
    const snapshot = canvas?.toDataURL("image/webp", 0.85) ?? "";

    // --- Download locally ---
    const link = document.createElement("a");
    link.href = snapshot;
    link.download = `${name.trim() || "whiteboard"}-${Date.now()}.webp`;
    link.click();

    // --- Persist to server ---
    getSocket(token).emit("board:save", {
      snapshot,
      name: name.trim() || "Untitled Board",
    });

    // Listen for confirmation once
    const socket = getSocket(token);
    socket.once("board:saved", () => {
      setSaving(false);
      setSaved(true);
      setTimeout(onClose, 1200);
    });
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-box" onClick={(e) => e.stopPropagation()}>
        <h2 className="modal-title">💾 Save Board</h2>
        <p className="modal-desc">
          Downloads a copy and saves to the server for the whole room.
        </p>
        <input
          id="save-name-input"
          className="modal-input"
          placeholder="Board name (optional)"
          value={name}
          onChange={(e) => setName(e.target.value)}
          maxLength={80}
          autoFocus
        />
        <div className="modal-actions">
          <button className="btn-secondary" onClick={onClose}>
            Cancel
          </button>
          <button
            id="confirm-save-btn"
            className="btn-primary"
            onClick={handleSave}
            disabled={saving || saved}
          >
            {saved ? "✅ Saved!" : saving ? "Saving…" : "Save & Download"}
          </button>
        </div>
      </div>
    </div>
  );
}
