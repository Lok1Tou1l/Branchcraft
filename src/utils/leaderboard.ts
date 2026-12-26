import type { LeaderboardEntry } from '../types/git';
import { loadLocalLeaderboard, saveLocalLeaderboardEntry } from './storage';

export type LeaderboardSource = 'db' | 'local';

export interface LeaderboardPayload {
  playerId: string;
  playerName: string;
  xp: number;
  solvedCount: number;
  totalStars: number;
  streak: number;
}

export interface LeaderboardResponse {
  entries: LeaderboardEntry[];
  totalPlayers: number;
  source: LeaderboardSource;
}

let apiRouteMissing = false;

/**
 * Fetches rankings directly from the server's leaderboard.db endpoint. If the
 * route is missing (404 on a static host), remembers that for the session so it
 * falls back cleanly without repeating 404 requests.
 */
export async function fetchLeaderboard(limit = 50): Promise<LeaderboardResponse> {
  if (apiRouteMissing) {
    const localEntries = loadLocalLeaderboard();
    return {
      entries: localEntries,
      totalPlayers: localEntries.length,
      source: 'local',
    };
  }

  try {
    const res = await fetch(`/api/leaderboard?limit=${encodeURIComponent(String(limit))}`, {
      cache: 'no-store',
    });
    if (res.ok) {
      const contentType = res.headers.get('content-type') || '';
      if (contentType.includes('application/json')) {
        const data = (await res.json()) as {
          entries?: LeaderboardEntry[];
          totalPlayers?: number;
        };
        return {
          entries: data.entries ?? [],
          totalPlayers: typeof data.totalPlayers === 'number' ? data.totalPlayers : (data.entries?.length ?? 0),
          source: 'db',
        };
      }
    }
    if (res.status === 404) {
      apiRouteMissing = true;
    }
  } catch {
    // Fall through to browser-saved response
  }

  const localEntries = loadLocalLeaderboard();
  return {
    entries: localEntries,
    totalPlayers: localEntries.length,
    source: 'local',
  };
}

/**
 * Saves/updates a player's score directly in leaderboard.db (and mirrors locally
 * so browser-saved fallback stays up to date on static hosts).
 */
export async function syncLeaderboardScore(payload: LeaderboardPayload): Promise<LeaderboardResponse> {
  // Always keep local copy updated with the player's real score
  const localEntries = saveLocalLeaderboardEntry(payload);

  if (apiRouteMissing) {
    return {
      entries: localEntries,
      totalPlayers: localEntries.length,
      source: 'local',
    };
  }

  try {
    const res = await fetch('/api/leaderboard', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    if (res.ok) {
      const contentType = res.headers.get('content-type') || '';
      if (contentType.includes('application/json')) {
        const data = (await res.json()) as {
          entries?: LeaderboardEntry[];
          totalPlayers?: number;
        };
        return {
          entries: data.entries ?? localEntries,
          totalPlayers: typeof data.totalPlayers === 'number' ? data.totalPlayers : (data.entries?.length ?? 0),
          source: 'db',
        };
      }
    }
    if (res.status === 404) {
      apiRouteMissing = true;
    }
  } catch {
    // Fall through to browser-saved response
  }

  return {
    entries: localEntries,
    totalPlayers: localEntries.length,
    source: 'local',
  };
}
