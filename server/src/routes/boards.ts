import { Router, Request, Response } from 'express';
import { boardService } from '../services/database';

const router = Router();

// GET /api/boards/:roomId — list saved boards for a room
router.get('/:roomId', async (req: Request, res: Response) => {
    try {
        const roomId = String(req.params['roomId']);
        const boards = await boardService.getBoardsByRoom(roomId);
        res.json(boards);
    } catch {
        res.status(500).json({ error: 'Failed to fetch boards' });
    }
});

// GET /api/boards/board/:id — get a single saved board (with snapshot)
router.get('/board/:id', async (req: Request, res: Response) => {
    try {
        const id = String(req.params['id']);
        const board = await boardService.getBoardById(id);
        if (!board) return res.status(404).json({ error: 'Board not found' });
        res.json(board);
    } catch {
        res.status(500).json({ error: 'Failed to fetch board' });
    }
});

export default router;
