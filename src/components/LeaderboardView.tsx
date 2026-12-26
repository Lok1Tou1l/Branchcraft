import { useCallback, useEffect, useState } from 'react';
import { CheckCircle2, Crown, Info, Lock, RefreshCw, Star, Trophy } from 'lucide-react';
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

interface PodiumStyle {
  roman: string;
  label: string;
  pedestalHeight: string;
  avatarSize: string;
  ring: string;
  badgeBg: string;
  badgeText: string;
  pedestalGrad: string;
  border: string;
  accentText: string;
  orderClass: string;
}

const PODIUM_STYLES: Record<1 | 2 | 3, PodiumStyle> = {
  1: {
    roman: 'I',
    label: '1st Place',
    pedestalHeight: 'h-40 sm:h-48',
    avatarSize: 'h-16 w-16 sm:h-20 sm:w-20 text-xl sm:text-2xl',
    ring: 'ring-4 ring-[#E5B84B]/60',
    badgeBg: 'bg-gradient-to-b from-[#F5D26A] to-[#C8931E]',
    badgeText: 'text-[#1F1706]',
    pedestalGrad: 'from-[#FBF3DA] via-[#F2E2AF] to-[#DFC478]',
    border: 'border-[#C8931E]/70',
    accentText: 'text-[#8C6108]',
    orderClass: 'order-1 sm:order-2',
  },
  2: {
    roman: 'II',
    label: '2nd Place',
    pedestalHeight: 'h-30 sm:h-36',
    avatarSize: 'h-14 w-14 sm:h-16 sm:w-16 text-lg sm:text-xl',
    ring: 'ring-4 ring-[#B9C9D8]/70',
    badgeBg: 'bg-gradient-to-b from-[#E7EEF5] to-[#A6B9CC]',
    badgeText: 'text-[#1A2A38]',
    pedestalGrad: 'from-[#F3F7FB] via-[#DFE8F1] to-[#C5D5E4]',
    border: 'border-[#8EA9C1]/80',
    accentText: 'text-[#425A70]',
    orderClass: 'order-2 sm:order-1',
  },
  3: {
    roman: 'III',
    label: '3rd Place',
    pedestalHeight: 'h-24 sm:h-28',
    avatarSize: 'h-14 w-14 sm:h-16 sm:w-16 text-lg sm:text-xl',
    ring: 'ring-4 ring-[#D4A17A]/60',
    badgeBg: 'bg-gradient-to-b from-[#E9BE9A] to-[#AD6F44]',
    badgeText: 'text-[#241307]',
    pedestalGrad: 'from-[#F9EFE6] via-[#ECD7C5] to-[#D4B193]',
    border: 'border-[#B47A52]/70',
    accentText: 'text-[#7A4A28]',
    orderClass: 'order-3',
  },
};

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[1][0]).toUpperCase();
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
  const [source, setSource] = useState<LeaderboardSource>('db');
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
  const topSlots: Array<{ rank: 1 | 2 | 3; entry?: LeaderboardEntry }> = [
    { rank: 2, entry: entries[1] },
    { rank: 1, entry: entries[0] },
    { rank: 3, entry: entries[2] },
  ];
  const restEntries = entries.slice(3);

  return (
    <main className="relative z-10 mx-auto w-full max-w-[1200px] px-4 py-8 sm:px-6 lg:px-8">
      {/* Hall Header */}
      <div className="flex flex-col gap-6 border-b border-[#C2D4E4] pb-7 md:flex-row md:items-end md:justify-between">
        <div>
          <h1
            className="font-display text-3xl font-bold tracking-wide text-[#152431] sm:text-4xl"
            style={{ textWrap: 'balance' }}
          >
            Hall of Heroes
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#4A6073] sm:text-base">
            {source === 'db'
              ? 'Champions inscribed in the hall leaderboard file, updated automatically after every solved trial.'
              : 'Champions updated automatically after every solved trial.'}
          </p>
          <div className="mt-3 flex flex-wrap items-center gap-2 text-xs sm:text-sm text-[#4A6073] tabular-nums">
            <span>
              {totalPlayers} ranked hero{totalPlayers === 1 ? '' : 'es'}
            </span>
            <span aria-hidden="true" className="text-[#9EB7CE]">·</span>
            <span>
              Your XP: <strong className="font-semibold text-[#152431]">{progress.xp}</strong>
            </span>
            <span aria-hidden="true" className="text-[#9EB7CE]">·</span>
            <span>{solvedCount}/{totalLevels} cleared</span>
            <span aria-hidden="true" className="text-[#9EB7CE]">·</span>
            <span>{totalStars} stars</span>
          </div>
        </div>

        <button
          type="button"
          onClick={loadRankings}
          disabled={loading}
          className="flex cursor-pointer items-center gap-2 self-start whitespace-nowrap rounded-lg border border-[#C2D4E4] bg-[#F8FBFE]/95 px-4 py-2 text-sm font-medium text-[#32495C] transition-colors hover:bg-[#E4EDF5] disabled:opacity-50 md:self-auto"
        >
          <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} aria-hidden="true" />
          <span>Refresh</span>
        </button>
      </div>

      {/* Grand Marble & Ice Podium Hall */}
      <section
        aria-label="Top three champions podium"
        className="relative mt-8 overflow-hidden rounded-2xl border border-[#8EB1CC] bg-gradient-to-b from-[#0E2033] via-[#152C44] to-[#1D3954] px-5 pt-10 pb-0 shadow-md sm:px-10 sm:pt-12"
      >
        {/* Architectural Hall Arches & Sunbeams (pure CSS/SVG, zero raster AI images) */}
        <svg
          viewBox="0 0 1000 380"
          preserveAspectRatio="none"
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 h-full w-full opacity-35"
        >
          <defs>
            <linearGradient id="hallBeam" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#D7ECFF" stopOpacity="0.34" />
              <stop offset="100%" stopColor="#D7ECFF" stopOpacity="0" />
            </linearGradient>
          </defs>
          {/* Central skylight beam on #1 champion */}
          <polygon points="415,0 585,0 670,380 330,380" fill="url(#hallBeam)" />
          {/* Side skylight beams */}
          <polygon points="155,0 285,0 320,380 120,380" fill="url(#hallBeam)" opacity="0.55" />
          <polygon points="715,0 845,0 880,380 680,380" fill="url(#hallBeam)" opacity="0.55" />
          {/* Fluted architectural columns */}
          {[70, 322, 678, 930].map((cx) => (
            <g key={cx} opacity="0.4">
              <rect x={cx - 18} y="0" width="36" height="380" fill="#0B1826" />
              <line x1={cx - 8} y1="0" x2={cx - 8} y2="380" stroke="#7AA5C7" strokeWidth="1" opacity="0.35" />
              <line x1={cx + 8} y1="0" x2={cx + 8} y2="380" stroke="#7AA5C7" strokeWidth="1" opacity="0.35" />
            </g>
          ))}
          {/* Vaulted arch outline */}
          <path d="M 100 380 L 100 180 Q 100 32 500 22 Q 900 32 900 180 L 900 380" fill="none" stroke="#8FBAD9" strokeWidth="1.4" opacity="0.45" />
        </svg>

        {/* Hall Caption */}
        <div className="relative z-10 text-center">
          <div className="inline-flex items-center gap-2 text-xs font-medium tracking-[0.22em] text-amber-200 uppercase">
            <Trophy className="h-3.5 w-3.5 text-[#F0C75E]" aria-hidden="true" />
            <span>Royal Podium of Hyrule</span>
          </div>
          <p className="mt-1 text-xs sm:text-sm text-sky-100/75">
            Top three heroes claim the golden, silver, and bronze pedestals.
          </p>
        </div>

        {/* 3-Pedestal Stage */}
        {loading && entries.length === 0 ? (
          <div className="relative z-10 py-20 text-center text-sm text-sky-100/80">
            Inscribing rankings from the hall ledger...
          </div>
        ) : (
          <div className="relative z-10 mx-auto mt-10 grid max-w-[820px] grid-cols-1 items-end gap-5 sm:grid-cols-3 sm:gap-4">
            {topSlots.map(({ rank, entry }) => {
              const style = PODIUM_STYLES[rank];
              const isMe = entry?.playerId === progress.playerId;

              return (
                <div
                  key={rank}
                  className={`flex flex-col items-center ${style.orderClass}`}
                >
                  {/* Champion Crest / Medallion above pedestal */}
                  {entry ? (
                    <div className="mb-3 flex flex-col items-center text-center">
                      {rank === 1 && (
                        <Crown
                          className="mb-1 h-7 w-7 fill-[#F5D26A] text-[#C8931E] drop-shadow-[0_2px_10px_rgba(245,210,106,0.45)]"
                          aria-hidden="true"
                        />
                      )}
                      <div
                        className={`flex items-center justify-center rounded-full font-display font-bold shadow-lg ${style.avatarSize} ${style.badgeBg} ${style.badgeText} ${style.ring}`}
                      >
                        {getInitials(entry.playerName)}
                      </div>
                      <h2 className="mt-2.5 max-w-[200px] truncate font-display text-base sm:text-lg font-bold text-[#F8FBFE]">
                        {entry.playerName}
                      </h2>
                      {isMe && (
                        <span className="mt-0.5 text-[11px] font-semibold tracking-wide text-sky-200">
                          Your Hero
                        </span>
                      )}
                      <div className="mt-1 font-mono text-sm font-bold text-amber-200 tabular-nums">
                        {entry.xp} XP
                      </div>
                      <div className="mt-0.5 flex items-center gap-2 text-[11px] text-sky-100/80 tabular-nums">
                        <span className="inline-flex items-center gap-0.5">
                          <Star className="h-3 w-3 fill-[#F0C75E] text-[#C8931E]" aria-hidden="true" />
                          {entry.totalStars}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{entry.solvedCount}/{totalLevels}</span>
                        <span aria-hidden="true">·</span>
                        <span>{entry.streak}d</span>
                      </div>
                    </div>
                  ) : (
                    <div className="mb-3 flex flex-col items-center text-center opacity-70">
                      <div
                        className={`flex items-center justify-center rounded-full border-2 border-dashed border-sky-200/45 bg-[#0C1926]/50 font-display font-semibold text-sky-100/50 ${style.avatarSize}`}
                      >
                        {style.roman}
                      </div>
                      <p className="mt-2.5 font-display text-sm font-semibold text-sky-100/70">
                        Open Pedestal
                      </p>
                      <p className="mt-0.5 text-[11px] text-sky-100/50">
                        {style.label}
                      </p>
                    </div>
                  )}

                  {/* Sculpted Stone & Ice Pedestal */}
                  <div
                    className={`flex w-full flex-col items-center justify-between rounded-t-xl border-x-2 border-t-2 bg-gradient-to-b px-4 pt-4 pb-5 shadow-inner ${style.pedestalHeight} ${style.pedestalGrad} ${style.border}`}
                  >
                    <span className={`font-display text-3xl sm:text-4xl font-bold tracking-wider ${style.accentText}`}>
                      {style.roman}
                    </span>
                    <div className={`text-[11px] font-semibold tracking-[0.18em] uppercase ${style.accentText}`}>
                      {style.label}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Marble Floor Step */}
        <div
          aria-hidden="true"
          className="relative z-10 h-3 w-full border-t border-sky-100/35 bg-gradient-to-r from-[#233E58] via-[#3A5A78] to-[#233E58]"
        />
      </section>

      {/* Session Hero Identity Bar */}
      <section className="mt-7 rounded-xl border border-[#C2D4E4] bg-[#F8FBFE]/95 p-5 backdrop-blur-sm">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <Lock className="h-4 w-4 text-[#C8931E] shrink-0" aria-hidden="true" />
              <h2 className="font-display text-lg font-bold text-[#152431]">
                {activeName ? `Playing as ${activeName}` : 'Hero name required'}
              </h2>
            </div>
            <p className="mt-1 text-sm text-[#4A6073]">
              {activeName
                ? 'Locked for this session (one name per session). Your score updates automatically after every solved trial.'
                : 'Choose your hero name on the start screen to record your score automatically.'}
            </p>
          </div>

          {activeName ? (
            <div className="inline-flex items-center gap-2 self-start rounded-lg border border-[#A9CED5] bg-[#E7F3F5] px-3.5 py-2 text-xs font-semibold text-[#1B5E6B] sm:self-auto shrink-0">
              <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{syncState === 'syncing' ? 'Updating score...' : 'Auto-sync active'}</span>
            </div>
          ) : (
            <button
              type="button"
              onClick={onOpenNamePrompt}
              className="cursor-pointer self-start whitespace-nowrap rounded-lg border border-[#123E47] bg-[#1B5E6B] px-5 py-2 text-sm font-semibold text-[#F8FBFE] transition-colors hover:bg-[#154C57] sm:self-auto"
            >
              Enter Hero Name
            </button>
          )}
        </div>

        {source === 'local' && (
          <div className="mt-4 flex items-start gap-2 rounded-lg border border-[#BFD3E5] bg-[#EDF4FA] px-3.5 py-2.5 text-xs text-[#32495C]">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#C8931E]" aria-hidden="true" />
            <span>
              The leaderboard database server isn&apos;t reachable on this host, so your rankings are being saved automatically in this browser.
            </span>
          </div>
        )}
      </section>

      {/* Remaining Hall Ledger (Ranks #4+) */}
      <section className="mt-7 overflow-hidden rounded-xl border border-[#C2D4E4] bg-[#F8FBFE]/95 backdrop-blur-sm">
        <div className="flex items-center justify-between border-b border-[#D5E2EE] bg-[#EDF4FA]/80 px-5 py-3">
          <h2 className="font-display text-sm font-bold tracking-wide text-[#152431]">
            Hall Ledger · Challengers
          </h2>
          <span className="text-xs text-[#60778B] tabular-nums">
            {restEntries.length} ranked below podium
          </span>
        </div>

        {restEntries.length === 0 ? (
          <div className="px-6 py-10 text-center text-sm text-[#4A6073]">
            {entries.length === 0
              ? 'No challengers inscribed yet. Solve a temple trial to claim the golden pedestal!'
              : 'All current heroes stand on the podium above. The next challenger will be inscribed at rank #4.'}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] border-collapse text-left text-sm tabular-nums">
              <thead>
                <tr className="border-b border-[#D5E2EE] bg-[#E4EDF5] text-xs font-semibold text-[#4A6073]">
                  <th className="px-5 py-3 w-20">Rank</th>
                  <th className="px-5 py-3">Hero</th>
                  <th className="px-5 py-3 text-right">Cleared</th>
                  <th className="px-5 py-3 text-right">Stars</th>
                  <th className="px-5 py-3 text-right">Streak</th>
                  <th className="px-5 py-3 text-right">XP</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#DEE9F3]">
                {restEntries.map((entry) => {
                  const isMe = entry.playerId === progress.playerId;
                  return (
                    <tr
                      key={entry.playerId}
                      className={isMe ? 'bg-[#E7F3F5]' : 'hover:bg-[#EDF4FA]'}
                    >
                      <td className="px-5 py-3.5 font-mono font-semibold text-[#4A6073]">
                        #{entry.rank}
                      </td>
                      <td className="px-5 py-3.5">
                        <span className="font-semibold text-[#152431]">{entry.playerName}</span>
                        {isMe && (
                          <span className="ml-2 text-xs font-semibold text-[#1B5E6B]">(You)</span>
                        )}
                      </td>
                      <td className="px-5 py-3.5 text-right text-[#32495C]">
                        {entry.solvedCount} / {totalLevels}
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <span className="inline-flex items-center justify-end gap-1 text-[#152431]">
                          <Star className="h-3.5 w-3.5 fill-[#D99B16] text-[#B8800E]" aria-hidden="true" />
                          {entry.totalStars}
                        </span>
                      </td>
                      <td className="px-5 py-3.5 text-right text-[#32495C]">
                        {entry.streak}d
                      </td>
                      <td className="px-5 py-3.5 text-right font-mono font-semibold text-[#152431]">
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
