import { Pool } from 'pg';
import { SavedBoard } from '../types';

let pool: Pool;

export async function connectDatabase(): Promise<void> {
    pool = new Pool({
        connectionString: process.env.DATABASE_URL,
        max: 20,
        idleTimeoutMillis: 30_000,
        connectionTimeoutMillis: 2_000
    });

    // Test connection
    const client = await pool.connect();
    client.release();
    console.log('✅ PostgreSQL connected');

    // Run migrations on boot
    await runMigrations();
}

async function runMigrations(): Promise<void> {
    await pool.query(`
    CREATE TABLE IF NOT EXISTS users (
      id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      name        VARCHAR(80) NOT NULL,
      email       VARCHAR(255) UNIQUE,
      created_at  TIMESTAMPTZ DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS rooms (
      id          VARCHAR(40) PRIMARY KEY,
      name        VARCHAR(120),
      created_by  VARCHAR(255),
      created_at  TIMESTAMPTZ DEFAULT NOW(),
      is_public   BOOLEAN DEFAULT true
    );

    CREATE TABLE IF NOT EXISTS boards (
      id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      room_id     VARCHAR(40) REFERENCES rooms(id) ON DELETE CASCADE,
      name        VARCHAR(120) NOT NULL DEFAULT 'Untitled',
      snapshot    TEXT NOT NULL,
      metadata    JSONB DEFAULT '{}',
      created_by  VARCHAR(255),
      created_at  TIMESTAMPTZ DEFAULT NOW()
    );
    CREATE INDEX IF NOT EXISTS boards_room_idx ON boards(room_id);

    CREATE TABLE IF NOT EXISTS messages (
      id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      room_id     VARCHAR(40) REFERENCES rooms(id) ON DELETE CASCADE,
      user_id     VARCHAR(255),
      user_name   VARCHAR(80),
      content     TEXT NOT NULL,
      sent_at     TIMESTAMPTZ DEFAULT NOW()
    );
    CREATE INDEX IF NOT EXISTS messages_room_idx ON messages(room_id, sent_at DESC);
  `);
    console.log('✅ Database migrations ran');
}

export const boardService = {
    async ensureRoom(roomId: string, createdBy: string): Promise<void> {
        await pool.query(
            `INSERT INTO rooms (id, created_by) VALUES ($1, $2)
       ON CONFLICT (id) DO NOTHING`,
            [roomId, createdBy]
        );
    },

    async saveBoard(data: Omit<SavedBoard, 'id'>): Promise<SavedBoard> {
        await boardService.ensureRoom(data.roomId, data.createdBy);
        const result = await pool.query<SavedBoard>(
            `INSERT INTO boards (room_id, name, snapshot, created_by, created_at)
       VALUES ($1, $2, $3, $4, $5) RETURNING *`,
            [data.roomId, data.name, data.snapshot, data.createdBy, data.createdAt]
        );
        return result.rows[0];
    },

    async getBoardsByRoom(roomId: string): Promise<SavedBoard[]> {
        const result = await pool.query<SavedBoard>(
            `SELECT id, room_id, name, created_by, created_at
       FROM boards WHERE room_id = $1
       ORDER BY created_at DESC LIMIT 20`,
            [roomId]
        );
        return result.rows;
    },

    async getBoardById(id: string): Promise<SavedBoard | null> {
        const result = await pool.query<SavedBoard>(
            'SELECT * FROM boards WHERE id = $1',
            [id]
        );
        return result.rows[0] ?? null;
    },

    async saveMessage(
        roomId: string, userId: string, userName: string, content: string
    ): Promise<void> {
        await pool.query(
            `INSERT INTO messages (room_id, user_id, user_name, content)
       VALUES ($1, $2, $3, $4)`,
            [roomId, userId, userName, content]
        );
    },

    async getMessages(roomId: string, limit = 50): Promise<object[]> {
        const result = await pool.query(
            `SELECT id, user_id, user_name, content, sent_at
       FROM messages WHERE room_id = $1
       ORDER BY sent_at ASC LIMIT $2`,
            [roomId, limit]
        );
        return result.rows;
    }
};
