# CollabBoard 🎨

A production-ready, real-time collaborative whiteboard built with **React**, **Node.js**, **Socket.io**, and **Claude Sonnet** AI.

---

## Features

| Feature           | Detail                                             |
| ----------------- | -------------------------------------------------- |
| Real-time drawing | Synchronized strokes with < 50ms latency           |
| Cursor presence   | Named, coloured live cursors for every user        |
| Room sessions     | Shareable room IDs — just share the URL            |
| Chat              | Persistent in-session messaging (Claude-moderated) |
| Save board        | Download PNG/WebP + persist to database            |
| AI suggestions    | Claude generates drawing ideas from a theme        |
| AI session naming | Claude names new rooms creatively                  |

---

## Stack

```
client/        React 18 + Vite + TypeScript + Zustand + Socket.io-client
server/        Node.js + Express + Socket.io + PostgreSQL + Redis
AI             Anthropic Claude Sonnet (claude-sonnet-4-5)
Infrastructure Docker Compose
```

---

## Quick Start (Local Dev)

### Prerequisites

- Node.js 18+
- PostgreSQL 14+ running locally (`whiteboard` database)
- Redis 6+ running locally
- Anthropic API key

### 1. Clone & install

```bash
# Server
cd server
cp .env.example .env          # fill in DATABASE_URL, REDIS_URL, ANTHROPIC_API_KEY, JWT_SECRET
npm install
npm run dev                   # starts on http://localhost:3001

# Client (new terminal)
cd client
npm install
npm run dev                   # starts on http://localhost:5173
```

### 2. Open the app

1. Go to `http://localhost:5173`
2. Enter your name, type or generate a Room ID
3. Share the URL `/room/<ROOM_ID>` with a collaborator
4. Draw together!

---

## Docker Compose (Production)

```bash
# Copy and fill in secrets
cp server/.env.example .env
# Set ANTHROPIC_API_KEY and JWT_SECRET in .env

docker compose up --build
```

- Client: `http://localhost:3000`
- Server: `http://localhost:3001`

---

## App Structure

```
Project/
├── client/                    # React frontend
│   ├── src/
│   │   ├── pages/             # Home, Whiteboard
│   │   ├── components/        # canvas, toolbar, chat, presence, ui
│   │   ├── hooks/             # useDrawing, useSocket
│   │   ├── store/             # Zustand (whiteboard + chat)
│   │   ├── services/          # socket singleton
│   │   └── types/
│   └── Dockerfile
├── server/                    # Node.js backend
│   ├── src/
│   │   ├── socket/            # Socket.io server + room manager + handlers
│   │   ├── routes/            # REST: /api/boards, /api/claude
│   │   ├── services/          # Redis, PostgreSQL, Claude
│   │   └── middleware/        # JWT auth
│   └── Dockerfile
└── docker-compose.yml
```

---

## Claude AI Integration

| Feature               | Endpoint / Event                         |
| --------------------- | ---------------------------------------- |
| Creative session name | `POST /api/claude/suggest-name`          |
| Drawing suggestions   | `POST /api/claude/drawing-suggestions`   |
| Chat moderation       | Internal (Socket.io `chat:send` handler) |

---

## WebSocket Event Reference

| Event           | Direction | Purpose             |
| --------------- | --------- | ------------------- |
| `room:join`     | C→S       | Join a room         |
| `draw:event`    | ↔         | Draw stroke segment |
| `cursor:move`   | C→S       | Cursor position     |
| `cursor:update` | S→C       | Remote cursor       |
| `chat:send`     | C→S       | Send message        |
| `chat:message`  | S→C       | Broadcast message   |
| `board:save`    | C→S       | Persist board       |
| `board:clear`   | ↔         | Clear for all       |

Full schema in `implementation_plan.md`.

---

## Environment Variables

| Variable            | Required | Description                                                 |
| ------------------- | -------- | ----------------------------------------------------------- |
| `ANTHROPIC_API_KEY` | ✅       | Claude API key                                              |
| `JWT_SECRET`        | ✅       | Long random string                                          |
| `DATABASE_URL`      | ✅       | PostgreSQL connection string                                |
| `REDIS_URL`         | ✅       | Redis connection string                                     |
| `CLIENT_URL`        | —        | Frontend origin for CORS (default: `http://localhost:3000`) |
| `ROOM_MAX_USERS`    | —        | Max users per room (default: 50)                            |
