import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

interface LeaderboardRow {
  playerId: string;
  playerName: string;
  xp: number;
  solvedCount: number;
  totalStars: number;
  streak: number;
  updatedAt: string;
}

interface LeaderboardDbFile {
  version: number;
  updatedAt: string;
  players: LeaderboardRow[];
}

const PLAYER_ID_RE = /^[a-zA-Z0-9_-]{8,64}$/;

/** Resolves a writable path for leaderboard.db (prefers ./data/leaderboard.db). */
function resolveDbPath(): string {
  const preferredDir = path.resolve(__dirname, 'data');
  const preferredPath = path.resolve(preferredDir, 'leaderboard.db');
  try {
    fs.mkdirSync(preferredDir, { recursive: true });
    fs.accessSync(preferredDir, fs.constants.W_OK);
    return preferredPath;
  } catch {
    const tmpDir = path.resolve('/tmp', 'hyrule-git-leaderboard');
    fs.mkdirSync(tmpDir, { recursive: true });
    return path.resolve(tmpDir, 'leaderboard.db');
  }
}

const DB_PATH = resolveDbPath();

/** Serializes writes so concurrent score updates never overwrite each other. */
let writeQueue: Promise<void> = Promise.resolve();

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

function normalizeRow(raw: unknown): LeaderboardRow | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  const playerId = typeof obj.playerId === 'string' ? obj.playerId.trim() : '';
  if (!PLAYER_ID_RE.test(playerId)) return null;

  const playerName = sanitizeName(obj.playerName);
  if (!playerName) return null;

  const xp = parseBoundedInt(Number(obj.xp), 0, 5000) ?? 0;
  const solvedCount = parseBoundedInt(Number(obj.solvedCount), 0, 12) ?? 0;
  const totalStars = parseBoundedInt(Number(obj.totalStars), 0, 36) ?? 0;
  const streak = parseBoundedInt(Number(obj.streak ?? 0), 0, 3650) ?? 0;
  const updatedAt =
    typeof obj.updatedAt === 'string' && obj.updatedAt.trim()
      ? obj.updatedAt.trim()
      : new Date().toISOString();

  return { playerId, playerName, xp, solvedCount, totalStars, streak, updatedAt };
}

function writeDbFile(players: LeaderboardRow[]): void {
  const dir = path.dirname(DB_PATH);
  fs.mkdirSync(dir, { recursive: true });
  const payload: LeaderboardDbFile = {
    version: 1,
    updatedAt: new Date().toISOString(),
    players,
  };
  const serialized = JSON.stringify(payload, null, 2) + '\n';
  const tempPath = path.join(dir, `.leaderboard.db.${process.pid}.${Date.now()}.tmp`);
  fs.writeFileSync(tempPath, serialized, 'utf8');
  fs.renameSync(tempPath, DB_PATH);
}

function readDbPlayers(): LeaderboardRow[] {
  try {
    if (!fs.existsSync(DB_PATH)) {
      writeDbFile([]);
      return [];
    }
    const rawText = fs.readFileSync(DB_PATH, 'utf8').trim();
    if (!rawText) {
      return [];
    }
    const parsed = JSON.parse(rawText) as Partial<LeaderboardDbFile> | LeaderboardRow[];
    const sourceList = Array.isArray(parsed)
      ? parsed
      : Array.isArray(parsed?.players)
      ? parsed.players
      : [];

    const byId = new Map<string, LeaderboardRow>();
    for (const item of sourceList) {
      const clean = normalizeRow(item);
      if (clean) {
        byId.set(clean.playerId, clean);
      }
    }
    return Array.from(byId.values());
  } catch {
    return [];
  }
}

function sortAndRank(players: LeaderboardRow[], limit: number) {
  const sorted = [...players].sort((a, b) => {
    if (b.xp !== a.xp) return b.xp - a.xp;
    if (b.totalStars !== a.totalStars) return b.totalStars - a.totalStars;
    if (b.solvedCount !== a.solvedCount) return b.solvedCount - a.solvedCount;
    return a.updatedAt.localeCompare(b.updatedAt);
  });

  return sorted.slice(0, limit).map((row, idx) => ({
    rank: idx + 1,
    ...row,
  }));
}

function upsertPlayerInDb(next: LeaderboardRow): Promise<{
  saved: LeaderboardRow;
  players: LeaderboardRow[];
}> {
  let result: { saved: LeaderboardRow; players: LeaderboardRow[] } = {
    saved: next,
    players: [next],
  };

  writeQueue = writeQueue
    .catch(() => undefined)
    .then(() => {
      const current = readDbPlayers();
      const idx = current.findIndex((p) => p.playerId === next.playerId);
      let saved: LeaderboardRow;

      if (idx >= 0) {
        const prev = current[idx];
        saved = {
          playerId: prev.playerId,
          playerName: next.playerName,
          xp: Math.max(prev.xp, next.xp),
          solvedCount: Math.max(prev.solvedCount, next.solvedCount),
          totalStars: Math.max(prev.totalStars, next.totalStars),
          streak: Math.max(prev.streak, next.streak),
          updatedAt: new Date().toISOString(),
        };
        current[idx] = saved;
      } else {
        saved = { ...next, updatedAt: new Date().toISOString() };
        current.push(saved);
      }

      writeDbFile(current);
      result = { saved, players: current };
    });

  return writeQueue.then(() => result);
}

// Ensure leaderboard.db exists cleanly at startup
if (!fs.existsSync(DB_PATH)) {
  writeDbFile([]);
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

      const players = readDbPlayers();
      const entries = sortAndRank(players, limit);
      res.json({
        entries,
        totalPlayers: players.length,
        storage: 'db',
      });
    } catch {
      res.status(500).json({ error: 'Failed to read leaderboard database file.' });
    }
  });

  app.post('/api/leaderboard', async (req, res) => {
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

      const { saved, players } = await upsertPlayerInDb({
        playerId,
        playerName,
        xp,
        solvedCount,
        totalStars,
        streak,
        updatedAt: new Date().toISOString(),
      });

      const entries = sortAndRank(players, 50);
      res.json({
        entry: saved,
        entries,
        totalPlayers: players.length,
        storage: 'db',
      });
    } catch {
      res.status(500).json({ error: 'Failed to write leaderboard database file.' });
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
    console.log(`A Link Between Branches server listening on http://0.0.0.0:${PORT} (db: ${DB_PATH})`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
