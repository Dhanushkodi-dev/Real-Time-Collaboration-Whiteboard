import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import boardsRouter from './routes/boards';
import claudeRouter from './routes/claude';

const app = express();

// ── Security ──────────────────────────────────────────────────────────────────
app.use(helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' }
}));
app.use(cors({
    origin: process.env.CLIENT_URL || 'http://localhost:3000',
    credentials: true
}));

// ── Body parsing (10 MB for base64 canvas snapshots) ─────────────────────────
app.use(express.json({ limit: '10mb' }));

// ── General API rate limiting ─────────────────────────────────────────────────
app.use('/api/', rateLimit({
    windowMs: 15 * 60_000, // 15 minute window
    max: 200,
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: 'Too many requests from this IP. Try again later.' }
}));

// ── Routes ────────────────────────────────────────────────────────────────────
app.use('/api/boards', boardsRouter);
app.use('/api/claude', claudeRouter);

// ── Guest auth helper (issues a temporary JWT for development / demo) ─────────
// In production replace this with your real auth provider (Google, Auth0, etc.)
import { signJwt } from './middleware/auth';
import { v4 as uuidv4 } from 'uuid';

app.post('/api/auth/guest', (req, res) => {
    const name = ((req.body as { name?: string }).name ?? '').trim().slice(0, 40)
        || `Guest-${Math.floor(Math.random() * 9999)}`;
    const token = signJwt({ sub: uuidv4(), name });
    res.json({ token, name });
});

// ── Health check ───────────────────────────────────────────────────────────────
app.get('/health', (_req, res) =>
    res.json({ status: 'ok', timestamp: Date.now() })
);

// ── Global error handler ──────────────────────────────────────────────────────
app.use((err: Error, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
    console.error('[server error]', err);
    res.status(500).json({ error: 'Internal server error' });
});

export default app;
