import React, { useState, useRef, useEffect } from "react";
import { useChatStore } from "../../store/chatStore";
import { useWhiteboardStore } from "../../store/whiteboardStore";
import { getSocket } from "../../services/socket";

export default function ChatPanel() {
  const { messages, isPanelOpen, closePanel } = useChatStore();
  const { token, myName } = useWhiteboardStore();
  const [input, setInput] = useState("");
  const bottomRef = useRef<HTMLDivElement>(null);

  // Auto-scroll to latest message
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const send = () => {
    const content = input.trim();
    if (!content || !token) return;
    getSocket(token).emit("chat:send", { content });
    setInput("");
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      send();
    }
  };

  if (!isPanelOpen) return null;

  return (
    <div className="chat-panel" id="chat-panel">
      {/* Header */}
      <div className="chat-header">
        <span className="chat-title">💬 Chat</span>
        <button
          className="chat-close-btn"
          onClick={closePanel}
          aria-label="Close chat"
        >
          ✕
        </button>
      </div>

      {/* Messages */}
      <div className="chat-messages">
        {messages.length === 0 && (
          <p className="chat-empty">No messages yet. Say hello! 👋</p>
        )}
        {messages.map((msg) => {
          const isMe = msg.userName === myName;
          return (
            <div
              key={msg.id}
              className={`chat-msg ${isMe ? "chat-msg--me" : ""}`}
            >
              {!isMe && <span className="chat-msg-name">{msg.userName}</span>}
              <div className="chat-msg-bubble">{msg.content}</div>
              <span className="chat-msg-time">
                {new Date(msg.timestamp).toLocaleTimeString([], {
                  hour: "2-digit",
                  minute: "2-digit",
                })}
              </span>
            </div>
          );
        })}
        <div ref={bottomRef} />
      </div>

      {/* Input */}
      <div className="chat-input-row">
        <textarea
          id="chat-input"
          className="chat-input"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={onKeyDown}
          placeholder="Type a message…"
          maxLength={500}
          rows={2}
        />
        <button
          id="chat-send-btn"
          className="chat-send-btn"
          onClick={send}
          disabled={!input.trim()}
        >
          ➤
        </button>
      </div>
    </div>
  );
}
