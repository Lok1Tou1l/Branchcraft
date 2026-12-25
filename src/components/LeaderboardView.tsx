import { useCallback, useEffect, useState } from 'react';
import { RefreshCw, Star, Trophy, CheckCircle2, Lock, Info } from 'lucide-react';
import type { LeaderboardEntry, PlayerProgress } from '../types/git';
import { fetchLeaderboard, type LeaderboardSource } from '../utils/leaderboard';

interface LeaderboardViewProps {
  progress: PlayerProgress;
  sessionName: string;
  solvedCount: number;
  totalStars: number;
  totalLevels: number;
  syncVersion: number;
  syncState: 'idle' | 'syncing' | 'saved';
  onOpenNamePrompt: () => void;
}

export function LeaderboardView({
  progress,
  sessionName,
  solvedCount,
  totalStars,
  totalLevels,
  syncVersion,
  syncState,
  onOpenNamePrompt,
}: LeaderboardViewProps) {
  const [entries, setEntries] = useState<LeaderboardEntry[]>([]);
  const [totalPlayers, setTotalPlayers] = useState<number>(0);
  const [source, setSource] = useState<LeaderboardSource>('sqlite');
  const [loading, setLoading] = useState<boolean>(true);

  const loadRankings = useCallback(async () => {
    setLoading(true);
    const result = await fetchLeaderboard(50);
    setEntries(result.entries);
    setTotalPlayers(result.totalPlayers);
    setSource(result.source);
    setLoading(false);
  }, []);

  useEffect(() => {
    loadRankings();
  }, [loadRankings, syncVersion]);

  const activeName = sessionName || progress.playerName;

  return (
    <main className="mx-auto w-full max-w-[1160px] px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-col gap-6 border-b border-[#D8CCB0] pb-8 md:flex-row md:items-end md:justify-between">
        <div>
          <h1
            className="font-display text-3xl font-bold tracking-wide text-[#18211C] sm:text-4xl"
            style={{ textWrap: 'balance' }}
          >
            Hall of Heroes
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#4F5A52] sm:text-base">
            {source === 'sqlite'
              ? 'Rankings stored persistently in SQLite and updated automatically whenever you solve a temple trial.'
              : 'Rankings updated automatically whenever you solve a temple trial.'}
          </p>
          <div className="mt-3 flex flex-wrap items-center gap-2 text-xs sm:text-sm text-[#4F5A52] tabular-nums">
            <span>{totalPlayers} ranked hero{totalPlayers === 1 ? '' : 'es'}</span>
            <span aria-hidden="true" className="text-[#C7B997]">·</span>
            <span>Your XP: <strong className="font-semibold text-[#18211C]">{progress.xp}</strong></span>
            <span aria-hidden="true" className="text-[#C7B997]">·</span>
            <span>{solvedCount}/{totalLevels} cleared</span>
            <span aria-hidden="true" className="text-[#C7B997]">·</span>
            <span>{totalStars} stars</span>
          </div>
        </div>

        <button
          type="button"
          onClick={loadRankings}
          disabled={loading}
          className="flex cursor-pointer items-center gap-2 self-start whitespace-nowrap rounded-lg border border-[#D8CCB0] bg-[#FCF9F2] px-4 py-2 text-sm font-medium text-[#3C4740] transition-colors hover:bg-[#F1EAD9] disabled:opacity-50 md:self-auto"
        >
          <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} aria-hidden="true" />
          <span>Refresh</span>
        </button>
      </div>

      {/* Session Hero Identity Card (locked for the session) */}
      <section className="mt-8 rounded-xl border border-[#D8CCB0] bg-[#FCF9F2] p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <Lock className="h-4 w-4 text-[#B8861B] shrink-0" aria-hidden="true" />
              <h2 className="font-display text-lg font-bold text-[#18211C]">
                {activeName ? `Playing as ${activeName}` : 'Hero name required'}
              </h2>
            </div>
            <p className="mt-1 text-sm text-[#4F5A52]">
              {activeName
                ? 'Locked for this session (one name per session). Your score updates automatically after every solved trial.'
                : 'Choose your hero name on the start screen to record your score automatically.'}
            </p>
          </div>

          {activeName ? (
            <div className="inline-flex items-center gap-2 self-start rounded-lg border border-[#B9DAC9] bg-[#ECF5F0] px-3.5 py-2 text-xs font-semibold text-[#1E6B47] sm:self-auto shrink-0">
              <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{syncState === 'syncing' ? 'Updating score...' : 'Auto-sync active'}</span>
            </div>
          ) : (
            <button
              type="button"
              onClick={onOpenNamePrompt}
              className="cursor-pointer self-start whitespace-nowrap rounded-lg border border-[#144B32] bg-[#1E6B47] px-5 py-2 text-sm font-semibold text-[#FCF9F2] transition-colors hover:bg-[#175538] sm:self-auto"
            >
              Enter Hero Name
            </button>
          )}
        </div>

        {source === 'local' && (
          <div className="mt-4 flex items-start gap-2 rounded-lg border border-[#E5D39F] bg-[#FBF4DF] px-3.5 py-2.5 text-xs text-[#6B4E0E]">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#B8861B]" aria-hidden="true" />
            <span>
              The SQLite leaderboard server isn&apos;t reachable on this host, so your rankings are being saved automatically in this browser.
            </span>
          </div>
        )}
      </section>

      {/* Leaderboard Table */}
      <section className="mt-8 overflow-hidden rounded-xl border border-[#D8CCB0] bg-[#FCF9F2]">
        {loading && entries.length === 0 ? (
          <div className="px-6 py-14 text-center text-sm text-[#646F66]">
            Loading rankings...
          </div>
        ) : entries.length === 0 ? (
          <div className="flex flex-col items-center justify-center px-6 py-16 text-center">
            <Trophy className="h-10 w-10 text-[#C9B88E]" aria-hidden="true" />
            <h3 className="mt-3 font-display text-lg font-bold text-[#18211C]">
              The tablet awaits its first hero
            </h3>
            <p className="mt-1 max-w-md text-sm text-[#4F5A52]">
              Solve a temple trial and your hero score will appear here automatically.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] border-collapse text-left text-sm tabular-nums">
              <thead>
                <tr className="border-b border-[#E5DCC5] bg-[#F2ECDC] text-xs font-semibold text-[#556058]">
                  <th className="px-5 py-3.5 w-20">Rank</th>
                  <th className="px-5 py-3.5">Hero</th>
                  <th className="px-5 py-3.5 text-right">Cleared</th>
                  <th className="px-5 py-3.5 text-right">Stars</th>
                  <th className="px-5 py-3.5 text-right">Streak</th>
                  <th className="px-5 py-3.5 text-right">XP</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EDE6D4]">
                {entries.map((entry) => {
                  const isMe = entry.playerId === progress.playerId;
                  return (
                    <tr
                      key={entry.playerId}
                      className={isMe ? 'bg-[#ECF5F0]' : 'hover:bg-[#F7F2E6]'}
                    >
                      <td className="px-5 py-4 font-mono font-semibold text-[#556058]">
                        #{entry.rank}
                      </td>
                      <td className="px-5 py-4">
                        <span className="font-semibold text-[#18211C]">{entry.playerName}</span>
                        {isMe && (
                          <span className="ml-2 text-xs font-semibold text-[#1E6B47]">(You)</span>
                        )}
                      </td>
                      <td className="px-5 py-4 text-right text-[#3C4740]">
                        {entry.solvedCount} / {totalLevels}
                      </td>
                      <td className="px-5 py-4 text-right">
                        <span className="inline-flex items-center justify-end gap-1 text-[#18211C]">
                          <Star className="h-3.5 w-3.5 fill-[#D99B16] text-[#B8800E]" aria-hidden="true" />
                          {entry.totalStars}
                        </span>
                      </td>
                      <td className="px-5 py-4 text-right text-[#3C4740]">
                        {entry.streak}d
                      </td>
                      <td className="px-5 py-4 text-right font-mono font-semibold text-[#18211C]">
                        {entry.xp}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </main>
  );
}
