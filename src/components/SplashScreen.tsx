import { ArrowRight, Trophy, Volume2, VolumeX } from 'lucide-react';
import {
  GDG_LOGO_SRC,
  GITHUB_WORKSHOP_ICON_SRC,
  GITHUB_WORKSHOP_LOGO_DARK_SRC,
  WINTER_WORKSHOP_ICON_SRC,
} from '../git/temples';

interface SplashScreenProps {
  onStart: () => void;
  onViewLeaderboard: () => void;
  muted: boolean;
  onToggleMute: () => void;
}

export function SplashScreen({ onStart, onViewLeaderboard, muted, onToggleMute }: SplashScreenProps) {
  return (
    <div
      className="fixed inset-0 z-50 flex flex-col items-center justify-between overflow-y-auto bg-[#0D1411] px-6 py-9 text-[#F8F3E6]"
      style={{
        backgroundImage:
          'radial-gradient(circle, rgba(212, 161, 42, 0.14) 1px, transparent 1px), linear-gradient(160deg, #0E1F17 0%, #0D1411 55%, #16142A 100%)',
        backgroundSize: '28px 28px, 100% 100%',
      }}
      role="dialog"
      aria-modal="true"
      aria-label="Welcome to The Legend of Zelda: A Link Between Branches"
    >
      {/* Sound toggle */}
      <button
        type="button"
        onClick={onToggleMute}
        aria-label={muted ? 'Unmute music and sounds' : 'Mute music and sounds'}
        title={muted ? 'Unmute music & sounds' : 'Mute music & sounds'}
        className="fixed right-5 top-5 z-20 flex h-10 w-10 cursor-pointer items-center justify-center rounded-lg border border-amber-200/30 bg-[#121B16]/80 text-[#F4ECDA] transition-colors hover:border-amber-300/70 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300"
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
        <span aria-hidden="true" className="hidden sm:inline-block h-6 w-px bg-amber-300/30" />
        <img
          src={GITHUB_WORKSHOP_LOGO_DARK_SRC}
          alt="GitHub Workshop"
          className="h-8 sm:h-10 w-auto object-contain opacity-95"
          referrerPolicy="no-referrer"
        />
        <span aria-hidden="true" className="hidden sm:inline-block h-6 w-px bg-amber-300/30" />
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
      <div className="animate-panel-rise relative z-10 my-8 flex max-w-2xl flex-col items-center text-center">
        <div className="flex items-center justify-center rounded-3xl border-2 border-[#D4A12A]/80 bg-[#121D17] p-3 shadow-2xl shadow-black/50">
          <img
            src={GITHUB_WORKSHOP_ICON_SRC}
            alt="GitHub Workshop official logo"
            className="h-20 w-20 sm:h-24 sm:w-24 object-contain"
            referrerPolicy="no-referrer"
          />
        </div>

        <p className="mt-6 text-xs font-medium tracking-[0.22em] text-amber-300">
          The Legend of Zelda
        </p>

        <h1
          className="mt-2 font-display text-3xl font-bold tracking-wider text-[#FBF6E9] sm:text-5xl"
          style={{ textWrap: 'balance' }}
        >
          A Link Between Branches
        </h1>

        <p className="mt-4 max-w-lg text-sm leading-relaxed text-slate-200 sm:text-base">
          Guide Link through four sacred temples. Untangle commits, branches, merges, and timelines to unite the golden Triforce.
        </p>

        <p className="mt-3 text-sm font-medium text-amber-200/90">
          a game by <span className="text-white">Lokman touil</span>
        </p>

        <div className="mt-8 flex flex-col items-center gap-3 sm:flex-row">
          <button
            type="button"
            onClick={onStart}
            className="flex cursor-pointer items-center gap-2 whitespace-nowrap rounded-lg border border-amber-300/60 bg-[#C8931E] px-7 py-3 text-sm font-bold text-[#14110A] shadow-lg transition-colors duration-150 hover:bg-[#DAA42A] active:bg-[#B28116] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300 focus-visible:ring-offset-2 focus-visible:ring-offset-[#0D1411]"
          >
            <span>Start Quest</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={onViewLeaderboard}
            className="flex cursor-pointer items-center gap-2 whitespace-nowrap rounded-lg border border-amber-200/30 bg-[#121B16]/80 px-6 py-3 text-sm font-semibold text-[#F4ECDA] transition-colors duration-150 hover:border-amber-300/60 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300 focus-visible:ring-offset-2 focus-visible:ring-offset-[#0D1411]"
          >
            <Trophy className="h-4 w-4 text-amber-400" aria-hidden="true" />
            <span>Leaderboard</span>
          </button>
        </div>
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
