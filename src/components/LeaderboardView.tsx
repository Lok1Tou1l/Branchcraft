import { useCallback, useEffect, useState } from 'react';
import { RefreshCw, Star, Trophy, CheckCircle2, AlertCircle } from 'lucide-react';
import type { LeaderboardEntry, PlayerProgress } from '../types/git';

interface LeaderboardViewProps {
  progress: PlayerProgress;
  solvedCount: number;
  totalStars: number;
  totalLevels: number;
  onUpdatePlayerName: (name: string) => void;
}

export function LeaderboardView({
  progress,
  solvedCount,
  totalStars,
  totalLevels,
  onUpdatePlayerName,
}: LeaderboardViewProps) {
  const [entries, setEntries] = useState<LeaderboardEntry[]>([]);
  const [totalPlayers, setTotalPlayers] = useState<number>(0);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string>('');
  const [nameInput, setNameInput] = useState<string>(progress.playerName);
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [submitMessage, setSubmitMessage] = useState<{ ok: boolean; text: string } | null>(null);

  const fetchLeaderboard = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await fetch('/api/leaderboard?limit=50');
      if (!res.ok) throw new Error('Unable to fetch leaderboard.');
      const data = (await res.json()) as { entries: LeaderboardEntry[]; totalPlayers: number };
      setEntries(data.entries ?? []);
      setTotalPlayers(data.totalPlayers ?? 0);
    } catch {
      setError('Could not load the SQLite leaderboard right now. Please try refreshing.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchLeaderboard();
  }, [fetchLeaderboard]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const cleaned = nameInput.trim();
    if (!cleaned) {
      setSubmitMessage({ ok: false, text: 'Enter a hero name before saving your score.' });
      return;
    }

    setSubmitting(true);
    setSubmitMessage(null);
    try {
      const res = await fetch('/api/leaderboard', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          playerId: progress.playerId,
          playerName: cleaned,
          xp: progress.xp,
          solvedCount,
          totalStars,
          streak: progress.streak,
        }),
      });
      const data = (await res.json()) as {
        error?: string;
        entries?: LeaderboardEntry[];
        totalPlayers?: number;
      };
      if (!res.ok) {
        setSubmitMessage({ ok: false, text: data.error || 'Could not save score.' });
        return;
      }
      onUpdatePlayerName(cleaned);
      if (data.entries) setEntries(data.entries);
      if (typeof data.totalPlayers === 'number') setTotalPlayers(data.totalPlayers);
      setSubmitMessage({ ok: true, text: 'Your score is carved into the Hall of Heroes.' });
    } catch {
      setSubmitMessage({ ok: false, text: 'Network error while saving your score.' });
    } finally {
      setSubmitting(false);
    }
  }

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
            Leaderboard rankings stored persistently in SQLite and ordered by total XP, stars earned, and temple trials cleared.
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
          onClick={fetchLeaderboard}
          disabled={loading}
          className="flex cursor-pointer items-center gap-2 self-start whitespace-nowrap rounded-lg border border-[#D8CCB0] bg-[#FCF9F2] px-4 py-2 text-sm font-medium text-[#3C4740] transition-colors hover:bg-[#F1EAD9] disabled:opacity-50 md:self-auto"
        >
          <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} aria-hidden="true" />
          <span>Refresh</span>
        </button>
      </div>

      {/* Submit / Update Score Form */}
      <section className="mt-8 rounded-xl border border-[#D8CCB0] bg-[#FCF9F2] p-6">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div className="flex-1">
            <h2 className="font-display text-lg font-bold text-[#18211C]">
              Record your quest
            </h2>
            <p className="mt-1 text-sm text-[#4F5A52]">
              Save your current progress ({progress.xp} XP · {solvedCount} cleared · {totalStars} stars) or update your name.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <input
              type="text"
              value={nameInput}
              onChange={(e) => setNameInput(e.target.value)}
              maxLength={28}
              placeholder="Your hero name"
              aria-label="Hero display name for leaderboard"
              className="w-full rounded-lg border border-[#C9B88E] bg-white px-3.5 py-2 text-sm text-[#18211C] placeholder:text-[#8E8B7E] focus:border-[#1E6B47] focus:outline-none focus:ring-2 focus:ring-[#1E6B47]/20 sm:w-60"
            />
            <button
              type="submit"
              disabled={submitting}
              className="cursor-pointer whitespace-nowrap rounded-lg border border-[#144B32] bg-[#1E6B47] px-5 py-2 text-sm font-semibold text-[#FCF9F2] transition-colors hover:bg-[#175538] disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B8861B] focus-visible:ring-offset-2"
            >
              {submitting ? 'Saving...' : progress.playerName ? 'Update Score' : 'Save Score'}
            </button>
          </form>
        </div>

        {submitMessage && (
          <div
            className={`mt-4 flex items-center gap-2 text-sm ${
              submitMessage.ok ? 'text-[#1E6B47]' : 'text-[#A62F1B]'
            }`}
          >
            {submitMessage.ok ? (
              <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
            ) : (
              <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
            )}
            <span>{submitMessage.text}</span>
          </div>
        )}
      </section>

      {/* Leaderboard Table */}
      <section className="mt-8 overflow-hidden rounded-xl border border-[#D8CCB0] bg-[#FCF9F2]">
        {error ? (
          <div className="flex flex-col items-center justify-center px-6 py-14 text-center">
            <AlertCircle className="h-8 w-8 text-[#B83A1E]" aria-hidden="true" />
            <p className="mt-3 text-sm text-[#3C4740]">{error}</p>
            <button
              type="button"
              onClick={fetchLeaderboard}
              className="mt-4 cursor-pointer rounded-lg border border-[#D8CCB0] bg-white px-4 py-2 text-sm font-medium text-[#3C4740] hover:bg-[#F1EAD9]"
            >
              Try again
            </button>
          </div>
        ) : loading && entries.length === 0 ? (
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
              Enter your name above and save your progress to claim the #1 spot in the Hall of Heroes.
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
