import type { LeaderboardEntry, PlayerProgress } from '../types/git';

const STORAGE_KEY = 'branchcraft_progress_v1';
const SESSION_NAME_KEY = 'branchcraft_session_name_v1';
const LOCAL_LEADERBOARD_KEY = 'branchcraft_local_leaderboard_v1';

export function generatePlayerId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `bc_${crypto.randomUUID().replace(/-/g, '').slice(0, 24)}`;
  }
  return `bc_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 12)}`;
}

export const DEFAULT_PROGRESS: PlayerProgress = {
  playerId: 'bc_default_player',
  playerName: '',
  levels: {},
  xp: 0,
  streak: 0,
  lastSolvedDate: null,
  muted: false,
};

export function loadProgress(): PlayerProgress {
  if (typeof window === 'undefined') return DEFAULT_PROGRESS;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return {
        ...DEFAULT_PROGRESS,
        playerId: generatePlayerId(),
      };
    }
    const parsed = JSON.parse(raw) as Partial<PlayerProgress>;
    const validId =
      typeof parsed.playerId === 'string' && /^[a-zA-Z0-9_-]{8,64}$/.test(parsed.playerId)
        ? parsed.playerId
        : generatePlayerId();
    return {
      playerId: validId,
      playerName: typeof parsed.playerName === 'string' ? parsed.playerName.slice(0, 28) : '',
      levels: parsed.levels && typeof parsed.levels === 'object' ? parsed.levels : {},
      xp: typeof parsed.xp === 'number' ? parsed.xp : 0,
      streak: typeof parsed.streak === 'number' ? parsed.streak : 0,
      lastSolvedDate: typeof parsed.lastSolvedDate === 'string' ? parsed.lastSolvedDate : null,
      muted: Boolean(parsed.muted),
    };
  } catch {
    return {
      ...DEFAULT_PROGRESS,
      playerId: generatePlayerId(),
    };
  }
}

export function saveProgress(progress: PlayerProgress): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadSessionName(): string {
  if (typeof window === 'undefined') return '';
  try {
    const raw = window.sessionStorage.getItem(SESSION_NAME_KEY);
    if (!raw) return '';
    return raw.replace(/[\u0000-\u001F\u007F]/g, '').replace(/\s+/g, ' ').trim().slice(0, 28);
  } catch {
    return '';
  }
}

export function saveSessionName(name: string): void {
  if (typeof window === 'undefined') return;
  try {
    const cleaned = name.replace(/[\u0000-\u001F\u007F]/g, '').replace(/\s+/g, ' ').trim().slice(0, 28);
    if (cleaned) {
      window.sessionStorage.setItem(SESSION_NAME_KEY, cleaned);
    }
  } catch {
    // Ignore storage errors
  }
}

type StoredLeaderboardRow = Omit<LeaderboardEntry, 'rank'>;

function rankRows(rows: StoredLeaderboardRow[]): LeaderboardEntry[] {
  const sorted = [...rows].sort((a, b) => {
    if (b.xp !== a.xp) return b.xp - a.xp;
    if (b.totalStars !== a.totalStars) return b.totalStars - a.totalStars;
    if (b.solvedCount !== a.solvedCount) return b.solvedCount - a.solvedCount;
    return a.updatedAt.localeCompare(b.updatedAt);
  });
  return sorted.map((row, idx) => ({ rank: idx + 1, ...row }));
}

export function loadLocalLeaderboard(): LeaderboardEntry[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(LOCAL_LEADERBOARD_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    const validRows = parsed.filter(
      (item): item is StoredLeaderboardRow =>
        Boolean(item) &&
        typeof item === 'object' &&
        typeof (item as StoredLeaderboardRow).playerId === 'string' &&
        typeof (item as StoredLeaderboardRow).playerName === 'string' &&
        typeof (item as StoredLeaderboardRow).xp === 'number'
    );
    return rankRows(validRows);
  } catch {
    return [];
  }
}

export function saveLocalLeaderboardEntry(entry: {
  playerId: string;
  playerName: string;
  xp: number;
  solvedCount: number;
  totalStars: number;
  streak: number;
}): LeaderboardEntry[] {
  if (typeof window === 'undefined') return [];
  const current = loadLocalLeaderboard().map(({ rank: _rank, ...row }) => row);
  const now = new Date().toISOString();
  const idx = current.findIndex((r) => r.playerId === entry.playerId);

  if (idx >= 0) {
    const existing = current[idx];
    current[idx] = {
      playerId: entry.playerId,
      playerName: existing.playerName,
      xp: Math.max(existing.xp, entry.xp),
      solvedCount: Math.max(existing.solvedCount, entry.solvedCount),
      totalStars: Math.max(existing.totalStars, entry.totalStars),
      streak: Math.max(existing.streak, entry.streak),
      updatedAt: now,
    };
  } else {
    current.push({
      playerId: entry.playerId,
      playerName: entry.playerName,
      xp: entry.xp,
      solvedCount: entry.solvedCount,
      totalStars: entry.totalStars,
      streak: entry.streak,
      updatedAt: now,
    });
  }

  try {
    window.localStorage.setItem(LOCAL_LEADERBOARD_KEY, JSON.stringify(current));
  } catch {
    // Ignore storage quota errors
  }

  return rankRows(current);
}
