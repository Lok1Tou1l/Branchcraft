import { useState } from 'react';
import { ArrowRight, Lock, Trophy, Volume2, VolumeX } from 'lucide-react';
import {
  GDG_LOGO_SRC,
  GITHUB_WORKSHOP_ICON_SRC,
  GITHUB_WORKSHOP_LOGO_DARK_SRC,
  WINTER_WORKSHOP_ICON_SRC,
} from '../git/temples';
import { SnowfallOverlay } from './SnowfallOverlay';

interface SplashScreenProps {
  sessionName: string;
  defaultName?: string;
  onStart: (name: string) => void;
  onViewLeaderboard: (name: string) => void;
  muted: boolean;
  onToggleMute: () => void;
}

export function SplashScreen({
  sessionName,
  defaultName = '',
  onStart,
  onViewLeaderboard,
  muted,
  onToggleMute,
}: SplashScreenProps) {
  const [nameInput, setNameInput] = useState<string>(sessionName || defaultName);
  const [nameError, setNameError] = useState<string>('');

  const isLocked = Boolean(sessionName);

  function resolveValidatedName(): string | null {
    if (isLocked) return sessionName;
    const cleaned = nameInput
      .replace(/[\u0000-\u001F\u007F]/g, '')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, 28);
    if (!cleaned) {
      setNameError('Enter your hero name to begin your quest.');
      return null;
    }
    setNameError('');
    return cleaned;
  }

  function handleStartClick() {
    const validName = resolveValidatedName();
    if (!validName) return;
    onStart(validName);
  }

  function handleLeaderboardClick() {
    const validName = resolveValidatedName();
    if (!validName) return;
    onViewLeaderboard(validName);
  }

  function handleFormSubmit(e: React.FormEvent) {
    e.preventDefault();
    handleStartClick();
  }

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col items-center justify-between overflow-y-auto bg-[#081320] px-6 py-9 text-[#F2F7FC]"
      style={{
        backgroundImage:
          'radial-gradient(ellipse 75% 45% at 50% 0%, rgba(125, 201, 240, 0.22) 0%, transparent 65%), radial-gradient(ellipse 55% 40% at 15% 85%, rgba(72, 149, 179, 0.18) 0%, transparent 65%), linear-gradient(165deg, #091727 0%, #0D1F33 52%, #15263D 100%)',
      }}
      role="dialog"
      aria-modal="true"
      aria-label="Welcome to The Legend of Zelda: A Link Between Branches"
    >
      <SnowfallOverlay tone="dark" className="z-0" />

      {/* Sound toggle */}
      <button
        type="button"
        onClick={onToggleMute}
        aria-label={muted ? 'Unmute music and sounds' : 'Mute music and sounds'}
        title={muted ? 'Unmute music & sounds' : 'Mute music & sounds'}
        className="fixed right-5 top-5 z-20 flex h-10 w-10 cursor-pointer items-center justify-center rounded-lg border border-sky-200/30 bg-[#0D1E30]/80 text-[#EBF5FC] transition-colors hover:border-sky-200/70 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-200"
      >
        {muted ? (
          <VolumeX className="h-4 w-4" aria-hidden="true" />
        ) : (
          <Volume2 className="h-4 w-4" aria-hidden="true" />
        )}
      </button>

      {/* Top official workshop & GDG lockups */}
      <div className="relative z-10 flex w-full max-w-4xl flex-wrap items-center justify-center gap-6 sm:gap-9 pt-1 pr-12 sm:pr-0">
        <img
          src="/assets/winter-workshops-logo-on-dark.svg"
          alt="Winter Workshops"
          className="h-8 sm:h-10 w-auto object-contain opacity-95"
          referrerPolicy="no-referrer"
        />
        <span aria-hidden="true" className="hidden sm:inline-block h-6 w-px bg-sky-200/30" />
        <img
          src={GITHUB_WORKSHOP_LOGO_DARK_SRC}
          alt="GitHub Workshop"
          className="h-8 sm:h-10 w-auto object-contain opacity-95"
          referrerPolicy="no-referrer"
        />
        <span aria-hidden="true" className="hidden sm:inline-block h-6 w-px bg-sky-200/30" />
        <div className="flex items-center rounded-lg bg-white/95 px-2.5 py-1 shadow-sm">
          <img
            src={GDG_LOGO_SRC}
            alt="Google Developer Group On Campus USTOMB"
            className="h-7 sm:h-8 w-auto object-contain"
            referrerPolicy="no-referrer"
          />
        </div>
      </div>

      {/* Center hero featuring official workshop emblem */}
      <div className="animate-panel-rise relative z-10 my-8 flex w-full max-w-2xl flex-col items-center text-center">
        <div className="flex items-center justify-center rounded-3xl border-2 border-[#A7D3EC]/75 bg-[#0F2235]/90 p-3 shadow-2xl shadow-black/50 backdrop-blur-sm">
          <img
            src={GITHUB_WORKSHOP_ICON_SRC}
            alt="GitHub Workshop official logo"
            className="h-20 w-20 sm:h-24 sm:w-24 object-contain"
            referrerPolicy="no-referrer"
          />
        </div>

        <p className="mt-6 text-xs font-medium tracking-[0.22em] text-sky-200">
          The Legend of Zelda
        </p>

        <h1
          className="mt-2 font-display text-3xl font-bold tracking-wider text-[#F6FAFE] sm:text-5xl"
          style={{ textWrap: 'balance' }}
        >
          A Link Between Branches
        </h1>

        <p className="mt-4 max-w-lg text-sm leading-relaxed text-slate-200 sm:text-base">
          Guide Link through four sacred temples. Untangle commits, branches, merges, and timelines to unite the golden Triforce.
        </p>

        <p className="mt-3 text-sm font-medium text-sky-200/90">
          a game by <span className="text-white">Lokman touil</span>
        </p>

        {/* Session Hero Name Entry */}
        <form onSubmit={handleFormSubmit} className="mt-7 w-full max-w-md">
          {isLocked ? (
            <div className="mx-auto flex items-center justify-center gap-2 rounded-lg border border-sky-200/35 bg-[#0E2032]/85 px-4 py-2.5 text-sm text-[#EAF3FB] backdrop-blur-sm">
              <Lock className="h-4 w-4 text-sky-200 shrink-0" aria-hidden="true" />
              <span>
                Hero: <strong className="font-semibold text-white">{sessionName}</strong>
              </span>
              <span aria-hidden="true" className="text-sky-200/40">·</span>
              <span className="text-xs text-sky-200/80">Locked for this session</span>
            </div>
          ) : (
            <div className="flex flex-col items-center">
              <label
                htmlFor="hero-name-input"
                className="text-xs font-semibold uppercase tracking-[0.16em] text-sky-200/90"
              >
                Enter your hero name
              </label>
              <input
                id="hero-name-input"
                type="text"
                value={nameInput}
                onChange={(e) => {
                  setNameInput(e.target.value);
                  if (nameError) setNameError('');
                }}
                maxLength={28}
                autoFocus
                autoComplete="nickname"
                placeholder="e.g. Link of Hyrule"
                className="mt-2 w-full rounded-lg border border-sky-200/35 bg-[#0D1E30]/90 px-4 py-2.5 text-center text-sm font-medium text-[#F4F9FD] placeholder:text-slate-400/80 focus:border-sky-200 focus:outline-none focus:ring-2 focus:ring-sky-300/30"
              />
              {nameError ? (
                <p role="alert" className="mt-2 text-xs font-medium text-amber-300">
                  {nameError}
                </p>
              ) : (
                <p className="mt-2 text-xs text-slate-300/80">
                  One name per session — your score updates automatically as you solve trials.
                </p>
              )}
            </div>
          )}

          <div className="mt-6 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <button
              type="submit"
              className="flex cursor-pointer items-center gap-2 whitespace-nowrap rounded-lg border border-amber-300/65 bg-[#C8931E] px-7 py-3 text-sm font-bold text-[#14110A] shadow-lg transition-colors duration-150 hover:bg-[#DAA42A] active:bg-[#B28116] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300 focus-visible:ring-offset-2 focus-visible:ring-offset-[#081320]"
            >
              <span>{isLocked ? 'Continue Quest' : 'Start Quest'}</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={handleLeaderboardClick}
              className="flex cursor-pointer items-center gap-2 whitespace-nowrap rounded-lg border border-sky-200/30 bg-[#0E2032]/80 px-6 py-3 text-sm font-semibold text-[#EAF3FB] backdrop-blur-sm transition-colors duration-150 hover:border-sky-200/65 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-200 focus-visible:ring-offset-2 focus-visible:ring-offset-[#081320]"
            >
              <Trophy className="h-4 w-4 text-amber-300" aria-hidden="true" />
              <span>Leaderboard</span>
            </button>
          </div>
        </form>
      </div>

      {/* Bottom workshop icon & summary */}
      <div className="relative z-10 flex flex-wrap items-center justify-center gap-4 pb-1 text-xs text-slate-300">
        <img
          src={WINTER_WORKSHOP_ICON_SRC}
          alt="Winter Workshops icon"
          className="h-5 w-5 object-contain"
          referrerPolicy="no-referrer"
        />
        <span>4 Sacred Temples</span>
        <span aria-hidden="true" className="text-amber-300/40">·</span>
        <span>12 Git Trials</span>
        <span aria-hidden="true" className="text-amber-300/40">·</span>
        <span>SQLite Hall of Heroes</span>
      </div>
    </div>
  );
}
