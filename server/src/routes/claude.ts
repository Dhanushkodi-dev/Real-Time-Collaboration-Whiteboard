import { Router, Request, Response } from 'express';
import rateLimit from 'express-rate-limit';
import { claudeService } from '../services/claudeService';

const router = Router();

// Strict per-IP rate limit for AI calls — they are expensive
const aiLimiter = rateLimit({
    windowMs: 60_000, // 1 minute
    max: 10,
    message: { error: 'Too many AI requests. Please wait a moment.' }
});

// POST /api/claude/suggest-name
// Generate a creative session name for a new room
router.post('/suggest-name', aiLimiter, async (_req: Request, res: Response) => {
    try {
        const name = await claudeService.generateSessionName();
        res.json({ name });
    } catch {
        res.status(500).json({ error: 'AI service unavailable' });
    }
});

// POST /api/claude/drawing-suggestions
// Body: { prompt: string }
router.post('/drawing-suggestions', aiLimiter, async (req: Request, res: Response) => {
    const { prompt } = req.body as { prompt?: string };
    if (!prompt || typeof prompt !== 'string' || !prompt.trim()) {
        return res.status(400).json({ error: 'prompt is required' });
    }
    try {
        const suggestions = await claudeService.getDrawingSuggestions(prompt.trim());
        res.json({ suggestions });
    } catch {
        res.status(500).json({ error: 'AI service unavailable' });
    }
});

export default router;
