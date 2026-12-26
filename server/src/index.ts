import 'dotenv/config';
import { createServer } from 'http';
import app from './app';
import { initializeSocket } from './socket';
import { connectRedis } from './services/redis';
import { connectDatabase } from './services/database';

const PORT = parseInt(process.env.PORT ?? '3001', 10);

async function bootstrap(): Promise<void> {
    // Connect services sequentially — order matters
    // (Redis adapter must be ready before socket server starts)
    await connectDatabase();
    await connectRedis();

    const httpServer = createServer(app);
    initializeSocket(httpServer);

    httpServer.listen(PORT, () => {
        console.log(`🚀 Server running at http://localhost:${PORT}`);
        console.log(`   Environment : ${process.env.NODE_ENV ?? 'development'}`);
    });

    // ── Graceful shutdown ─────────────────────────────────────────────────────
    const shutdown = (signal: string) => {
        console.log(`\n${signal} received — shutting down gracefully...`);
        httpServer.close(() => {
            console.log('HTTP server closed');
            process.exit(0);
        });
        setTimeout(() => process.exit(1), 10_000); // Force-exit after 10 s
    };

    process.on('SIGTERM', () => shutdown('SIGTERM'));
    process.on('SIGINT', () => shutdown('SIGINT'));
}

bootstrap().catch((err) => {
    console.error('Fatal startup error:', err);
    process.exit(1);
});
