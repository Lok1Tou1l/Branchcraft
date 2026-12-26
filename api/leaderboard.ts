import fs from 'node:fs';
import path from 'node:path';
import type { IncomingMessage, ServerResponse } from 'node:http';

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

interface ReqWithExtras extends IncomingMessage {
  body?: unknown;
  query?: Record<string, string | string[] | undefined>;
}

interface ResWithExtras extends ServerResponse {
  status?: (code: number) => ResWithExtras;
  json?: (payload: unknown) => void;
}

const PLAYER_ID_RE = /^[a-zA-Z0-9_-]{8,64}$/;
const MAX_BODY_BYTES = 16 * 1024;

function getSeedDbPath(): string {
  return path.resolve(process.cwd(), 'data', 'leaderboard.db');
}

function resolveWritableDbPath(): string {
  const preferredDir = path.resolve(process.cwd(), 'data');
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

const DB_PATH = resolveWritableDbPath();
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

function parseDbText(rawText: string): LeaderboardRow[] {
  const trimmed = rawText.trim();
  if (!trimmed) return [];
  const parsed = JSON.parse(trimmed) as Partial<LeaderboardDbFile> | LeaderboardRow[];
  const list = Array.isArray(parsed)
    ? parsed
    : Array.isArray(parsed?.players)
    ? parsed.players
    : [];

  const byId = new Map<string, LeaderboardRow>();
  for (const item of list) {
    const clean = normalizeRow(item);
    if (clean) byId.set(clean.playerId, clean);
  }
  return Array.from(byId.values());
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
      const seedPath = getSeedDbPath();
      if (seedPath !== DB_PATH && fs.existsSync(seedPath)) {
        const seeded = parseDbText(fs.readFileSync(seedPath, 'utf8'));
        writeDbFile(seeded);
        return seeded;
      }
      writeDbFile([]);
      return [];
    }
    return parseDbText(fs.readFileSync(DB_PATH, 'utf8'));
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

function sendJson(res: ResWithExtras, statusCode: number, payload: unknown): void {
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  if (typeof res.status === 'function' && typeof res.json === 'function') {
    res.status(statusCode).json?.(payload);
    return;
  }
  res.statusCode = statusCode;
  res.end(JSON.stringify(payload));
}

async function readJsonBody(req: ReqWithExtras): Promise<Record<string, unknown> | null> {
  if (req.body && typeof req.body === 'object' && !Buffer.isBuffer(req.body)) {
    return req.body as Record<string, unknown>;
  }
  if (typeof req.body === 'string') {
    const parsed = JSON.parse(req.body);
    return parsed && typeof parsed === 'object' ? (parsed as Record<string, unknown>) : null;
  }

  return await new Promise((resolve) => {
    const chunks: Buffer[] = [];
    let size = 0;
    req.on('data', (chunk: Buffer) => {
      size += chunk.length;
      if (size > MAX_BODY_BYTES) {
        resolve(null);
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      try {
        const text = Buffer.concat(chunks).toString('utf8').trim();
        if (!text) {
          resolve(null);
          return;
        }
        const parsed = JSON.parse(text);
        resolve(parsed && typeof parsed === 'object' ? (parsed as Record<string, unknown>) : null);
      } catch {
        resolve(null);
      }
    });
    req.on('error', () => resolve(null));
  });
}

function upsertPlayer(next: LeaderboardRow): Promise<{ saved: LeaderboardRow; players: LeaderboardRow[] }> {
  let result = { saved: next, players: [next] };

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

export default async function handler(req: ReqWithExtras, res: ResWithExtras): Promise<void> {
  const method = (req.method || 'GET').toUpperCase();

  if (method === 'GET') {
    try {
      let rawLimit: string | undefined;
      if (req.query?.limit !== undefined) {
        rawLimit = Array.isArray(req.query.limit) ? req.query.limit[0] : req.query.limit;
      } else if (req.url) {
        rawLimit = new URL(req.url, 'http://localhost').searchParams.get('limit') ?? undefined;
      }

      const limitParam = Number(rawLimit);
      const limit = Number.isFinite(limitParam)
        ? Math.max(1, Math.min(100, Math.floor(limitParam)))
        : 50;

      const players = readDbPlayers();
      const entries = sortAndRank(players, limit);
      sendJson(res, 200, {
        entries,
        totalPlayers: players.length,
        storage: 'db',
      });
    } catch {
      sendJson(res, 500, { error: 'Failed to read leaderboard database file.' });
    }
    return;
  }

  if (method === 'POST') {
    try {
      const body = await readJsonBody(req);
      if (!body) {
        sendJson(res, 400, { error: 'Invalid request payload.' });
        return;
      }

      const playerId = typeof body.playerId === 'string' ? body.playerId.trim() : '';
      if (!PLAYER_ID_RE.test(playerId)) {
        sendJson(res, 400, { error: 'Invalid player identifier.' });
        return;
      }

      const playerName = sanitizeName(body.playerName);
      if (!playerName) {
        sendJson(res, 400, { error: 'Display name must be between 1 and 28 characters.' });
        return;
      }

      const xp = parseBoundedInt(body.xp, 0, 5000);
      const solvedCount = parseBoundedInt(body.solvedCount, 0, 12);
      const totalStars = parseBoundedInt(body.totalStars, 0, 36);
      const streak = parseBoundedInt(body.streak ?? 0, 0, 3650);

      if (xp === null || solvedCount === null || totalStars === null || streak === null) {
        sendJson(res, 400, { error: 'Score values are out of range.' });
        return;
      }

      const { saved, players } = await upsertPlayer({
        playerId,
        playerName,
        xp,
        solvedCount,
        totalStars,
        streak,
        updatedAt: new Date().toISOString(),
      });

      sendJson(res, 200, {
        entry: saved,
        entries: sortAndRank(players, 50),
        totalPlayers: players.length,
        storage: 'db',
      });
    } catch {
      sendJson(res, 500, { error: 'Failed to write leaderboard database file.' });
    }
    return;
  }

  res.setHeader('Allow', 'GET, POST');
  sendJson(res, 405, { error: 'Method not allowed.' });
}
