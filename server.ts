import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const DATA_DIR = path.resolve(__dirname, 'data');
fs.mkdirSync(DATA_DIR, { recursive: true });
const DB_PATH = path.resolve(DATA_DIR, 'leaderboard.sqlite');

const db = new DatabaseSync(DB_PATH);
db.exec(`
  PRAGMA journal_mode = WAL;
  CREATE TABLE IF NOT EXISTS leaderboard (
    player_id TEXT PRIMARY KEY,
    player_name TEXT NOT NULL,
    xp INTEGER NOT NULL DEFAULT 0 CHECK (xp >= 0 AND xp <= 5000),
    solved_count INTEGER NOT NULL DEFAULT 0 CHECK (solved_count >= 0 AND solved_count <= 12),
    total_stars INTEGER NOT NULL DEFAULT 0 CHECK (total_stars >= 0 AND total_stars <= 36),
    streak INTEGER NOT NULL DEFAULT 0 CHECK (streak >= 0 AND streak <= 3650),
    updated_at TEXT NOT NULL DEFAULT (datetime('now'))
  );
  CREATE INDEX IF NOT EXISTS idx_leaderboard_rank
    ON leaderboard (xp DESC, total_stars DESC, solved_count DESC, updated_at ASC);
`);

const selectTopStmt = db.prepare(`
  SELECT
    player_id AS playerId,
    player_name AS playerName,
    xp,
    solved_count AS solvedCount,
    total_stars AS totalStars,
    streak,
    updated_at AS updatedAt
  FROM leaderboard
  ORDER BY xp DESC, total_stars DESC, solved_count DESC, updated_at ASC
  LIMIT ?
`);

const countPlayersStmt = db.prepare(`SELECT COUNT(*) AS total FROM leaderboard`);

const selectPlayerStmt = db.prepare(`
  SELECT
    player_id AS playerId,
    player_name AS playerName,
    xp,
    solved_count AS solvedCount,
    total_stars AS totalStars,
    streak,
    updated_at AS updatedAt
  FROM leaderboard
  WHERE player_id = ?
`);

const upsertPlayerStmt = db.prepare(`
  INSERT INTO leaderboard (player_id, player_name, xp, solved_count, total_stars, streak, updated_at)
  VALUES (?, ?, ?, ?, ?, ?, datetime('now'))
  ON CONFLICT(player_id) DO UPDATE SET
    player_name = excluded.player_name,
    xp = MAX(leaderboard.xp, excluded.xp),
    solved_count = MAX(leaderboard.solved_count, excluded.solved_count),
    total_stars = MAX(leaderboard.total_stars, excluded.total_stars),
    streak = MAX(leaderboard.streak, excluded.streak),
    updated_at = datetime('now')
`);

const PLAYER_ID_RE = /^[a-zA-Z0-9_-]{8,64}$/;

function sanitizeName(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const cleaned = raw
    .replace(/[\u0000-\u001F\u007F]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  if (cleaned.length < 1 || cleaned.length > 28) return null;
  return cleaned;
}

function parseBoundedInt(raw: unknown, min: number, max: number): number | null {
  if (typeof raw !== 'number' || !Number.isFinite(raw)) return null;
  const val = Math.floor(raw);
  if (val < min || val > max) return null;
  return val;
}

interface LeaderboardRow {
  playerId: string;
  playerName: string;
  xp: number;
  solvedCount: number;
  totalStars: number;
  streak: number;
  updatedAt: string;
}

function getRankedEntries(limit: number) {
  const rows = selectTopStmt.all(limit) as unknown as LeaderboardRow[];
  return rows.map((row, idx) => ({
    rank: idx + 1,
    ...row,
  }));
}

async function startServer() {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '16kb' }));

  app.get('/api/leaderboard', (req, res) => {
    try {
      const limitParam = Number(req.query.limit);
      const limit = Number.isFinite(limitParam)
        ? Math.max(1, Math.min(100, Math.floor(limitParam)))
        : 50;

      const entries = getRankedEntries(limit);
      const countRow = countPlayersStmt.get() as { total: number } | undefined;
      res.json({
        entries,
        totalPlayers: countRow?.total ?? entries.length,
      });
    } catch {
      res.status(500).json({ error: 'Failed to load leaderboard.' });
    }
  });

  app.post('/api/leaderboard', (req, res) => {
    try {
      const body = req.body as Record<string, unknown> | undefined;
      if (!body || typeof body !== 'object') {
        res.status(400).json({ error: 'Invalid request payload.' });
        return;
      }

      const playerId = typeof body.playerId === 'string' ? body.playerId.trim() : '';
      if (!PLAYER_ID_RE.test(playerId)) {
        res.status(400).json({ error: 'Invalid player identifier.' });
        return;
      }

      const playerName = sanitizeName(body.playerName);
      if (!playerName) {
        res.status(400).json({ error: 'Display name must be between 1 and 28 characters.' });
        return;
      }

      const xp = parseBoundedInt(body.xp, 0, 5000);
      const solvedCount = parseBoundedInt(body.solvedCount, 0, 12);
      const totalStars = parseBoundedInt(body.totalStars, 0, 36);
      const streak = parseBoundedInt(body.streak ?? 0, 0, 3650);

      if (xp === null || solvedCount === null || totalStars === null || streak === null) {
        res.status(400).json({ error: 'Score values are out of range.' });
        return;
      }

      upsertPlayerStmt.run(playerId, playerName, xp, solvedCount, totalStars, streak);

      const saved = selectPlayerStmt.get(playerId) as unknown as LeaderboardRow | undefined;
      const entries = getRankedEntries(50);
      const countRow = countPlayersStmt.get() as { total: number } | undefined;

      res.json({
        entry: saved ?? null,
        entries,
        totalPlayers: countRow?.total ?? entries.length,
      });
    } catch {
      res.status(500).json({ error: 'Failed to save leaderboard score.' });
    }
  });

  // Always reject unknown /api routes with JSON 404
  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'API route not found.' });
  });

  const isProd = process.env.NODE_ENV === 'production';
  const PORT = Number(process.env.PORT) || 3000;

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: process.env.DISABLE_HMR !== 'true',
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.resolve(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`A Link Between Branches server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
