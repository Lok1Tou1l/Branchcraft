import type { PlayerProgress } from '../types/git';

const STORAGE_KEY = 'branchcraft_progress_v1';

function generatePlayerId(): string {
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
