import { useWhiteboardStore } from "../../store/whiteboardStore";
import type { DrawTool } from "../../types";

const TOOLS: { id: DrawTool; label: string; icon: string }[] = [
  { id: "pen", label: "Pen", icon: "✏️" },
  { id: "eraser", label: "Eraser", icon: "🧹" },
  { id: "line", label: "Line", icon: "╱" },
  { id: "rect", label: "Rect", icon: "▭" },
  { id: "circle", label: "Circle", icon: "○" },
];

const PRESET_COLORS = [
  "#1a1a2e",
  "#e74c3c",
  "#e67e22",
  "#f1c40f",
  "#2ecc71",
  "#3498db",
  "#9b59b6",
  "#1abc9c",
  "#ffffff",
  "#ecf0f1",
];

const LINE_WIDTHS = [2, 4, 8, 14, 22];

interface ToolbarProps {
  onSave: () => void;
  onClear: () => void;
  onAiSuggest: () => void;
}

export default function Toolbar({
  onSave,
  onClear,
  onAiSuggest,
}: ToolbarProps) {
  const { tool, color, lineWidth, setTool, setColor, setLineWidth } =
    useWhiteboardStore();

  return (
    <aside className="toolbar">
      {/* Tool selector */}
      <div className="toolbar-section">
        <span className="toolbar-label">Tools</span>
        <div className="tool-group">
          {TOOLS.map((t) => (
            <button
              key={t.id}
              id={`tool-${t.id}`}
              className={`tool-btn ${tool === t.id ? "tool-btn--active" : ""}`}
              onClick={() => setTool(t.id)}
              title={t.label}
            >
              {t.icon}
            </button>
          ))}
        </div>
      </div>

      {/* Colour presets + custom */}
      <div className="toolbar-section">
        <span className="toolbar-label">Color</span>
        <div className="color-grid">
          {PRESET_COLORS.map((c) => (
            <button
              key={c}
              className={`color-swatch ${color === c ? "color-swatch--active" : ""}`}
              style={{ background: c }}
              onClick={() => setColor(c)}
              title={c}
            />
          ))}
        </div>
        <label className="custom-color-wrap" title="Custom color">
          <input
            type="color"
            value={color}
            onChange={(e) => setColor(e.target.value)}
            className="custom-color-input"
          />
          <span className="custom-color-label" style={{ background: color }}>
            🎨
          </span>
        </label>
      </div>

      {/* Line width */}
      <div className="toolbar-section">
        <span className="toolbar-label">Size</span>
        <div className="size-group">
          {LINE_WIDTHS.map((w) => (
            <button
              key={w}
              className={`size-btn ${lineWidth === w ? "size-btn--active" : ""}`}
              onClick={() => setLineWidth(w)}
              title={`${w}px`}
            >
              <span
                className="size-dot"
                style={{ width: w, height: w, background: color }}
              />
            </button>
          ))}
        </div>
      </div>

      {/* Actions */}
      <div className="toolbar-section toolbar-actions">
        <button
          id="btn-ai-suggest"
          className="action-btn action-btn--ai"
          onClick={onAiSuggest}
          title="AI Drawing Suggestions"
        >
          ✨ AI
        </button>
        <button
          id="btn-clear"
          className="action-btn action-btn--danger"
          onClick={onClear}
          title="Clear board"
        >
          🗑
        </button>
        <button
          id="btn-save"
          className="action-btn action-btn--primary"
          onClick={onSave}
          title="Save board"
        >
          💾
        </button>
      </div>
    </aside>
  );
}
