import { useState } from "react";

interface AiSuggestionsPanelProps {
  onClose: () => void;
}

export default function AiSuggestionsPanel({
  onClose,
}: AiSuggestionsPanelProps) {
  const [prompt, setPrompt] = useState("");
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const fetchSuggestions = async () => {
    if (!prompt.trim()) return;
    setLoading(true);
    setError("");
    setSuggestions([]);
    try {
      const res = await fetch(
        `${import.meta.env.VITE_SERVER_URL as string}/api/claude/drawing-suggestions`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ prompt: prompt.trim() }),
        },
      );
      const data = (await res.json()) as {
        suggestions?: string[];
        error?: string;
      };
      if (data.suggestions) setSuggestions(data.suggestions);
      else setError(data.error ?? "No suggestions returned.");
    } catch {
      setError("Could not reach the AI service. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-box ai-panel" onClick={(e) => e.stopPropagation()}>
        <h2 className="modal-title">✨ AI Drawing Suggestions</h2>
        <p className="modal-desc">
          Describe a theme or scene and Claude will suggest drawable elements.
        </p>
        <div className="ai-input-row">
          <input
            id="ai-prompt-input"
            className="modal-input"
            placeholder="e.g. cozy coffee shop, outer space, mountain landscape…"
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && fetchSuggestions()}
            maxLength={200}
            autoFocus
          />
          <button
            id="ai-suggest-btn"
            className="btn-primary"
            onClick={fetchSuggestions}
            disabled={loading || !prompt.trim()}
          >
            {loading ? "⏳" : "✨ Generate"}
          </button>
        </div>

        {error && <p className="ai-error">{error}</p>}

        {suggestions.length > 0 && (
          <ul className="ai-suggestions-list">
            {suggestions.map((s, i) => (
              <li key={i} className="ai-suggestion-item">
                <span className="ai-suggestion-num">{i + 1}</span>
                {s}
              </li>
            ))}
          </ul>
        )}

        <div className="modal-actions">
          <button className="btn-secondary" onClick={onClose}>
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
