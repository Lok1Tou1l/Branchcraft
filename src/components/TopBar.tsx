import { Volume2, VolumeX } from 'lucide-react';

export type AppView = 'play' | 'levels' | 'leaderboard' | 'sandbox' | 'cheatsheet';

interface TopBarProps {
  view: AppView;
  onNavigate: (view: AppView) => void;
  primaryLabel: string;
  onPrimaryAction: () => void;
  muted: boolean;
  onToggleMute: () => void;
}

const NAV_ITEMS: { id: AppView; label: string }[] = [
  { id: 'play', label: 'Play' },
  { id: 'levels', label: 'Temples' },
  { id: 'leaderboard', label: 'Leaderboard' },
  { id: 'sandbox', label: 'Sandbox' },
  { id: 'cheatsheet', label: 'Cheat Sheet' },
];

export function TopBar({
  view,
  onNavigate,
  primaryLabel,
  onPrimaryAction,
  muted,
  onToggleMute,
}: TopBarProps) {
  return (
    <header className="sticky top-0 z-30 h-16 w-full border-b border-[#D8CCB0] bg-[#FBF8F0]/95 backdrop-blur-sm">
      <div className="mx-auto flex h-full max-w-[1440px] items-center justify-between gap-6 px-4 sm:px-6 lg:px-8">
        {/* Zone 1: Logo mark + Hylian wordmark */}
        <button
          type="button"
          onClick={() => onNavigate('play')}
          title="The Legend of Zelda: A Link Between Branches"
          className="font-display flex cursor-pointer items-center gap-2.5 whitespace-nowrap shrink-0 text-base sm:text-lg font-bold tracking-wide text-[#18211C] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E6B47] focus-visible:ring-offset-2 rounded-sm"
        >
          <img
            src="/assets/github-workshop-icon.svg"
            alt=""
            className="h-8 w-8 rounded-lg border border-[#C9B37C] object-contain shrink-0"
            referrerPolicy="no-referrer"
          />
          <span>A Link Between Branches</span>
        </button>

        {/* Zone 2: Clean single-line text navigation links */}
        <nav aria-label="Primary" className="flex items-center gap-5 sm:gap-7 overflow-x-auto">
          {NAV_ITEMS.map((item) => {
            const active = view === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(item.id)}
                className={`cursor-pointer whitespace-nowrap shrink-0 border-b-2 py-1 text-sm font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E6B47] focus-visible:ring-offset-2 ${
                  active
                    ? 'border-[#B8861B] text-[#18211C] font-semibold'
                    : 'border-transparent text-[#556058] hover:border-[#C9B88E] hover:text-[#18211C]'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Sound toggle + single primary action button */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onToggleMute}
            aria-label={muted ? 'Unmute music and sounds' : 'Mute music and sounds'}
            title={muted ? 'Unmute music & sounds' : 'Mute music & sounds'}
            className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg border border-[#D8CCB0] bg-[#FCF9F2] text-[#3C4740] transition-colors duration-150 hover:bg-[#F1EAD9] hover:text-[#18211C] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B8861B] focus-visible:ring-offset-2"
          >
            {muted ? (
              <VolumeX className="h-4 w-4" aria-hidden="true" />
            ) : (
              <Volume2 className="h-4 w-4" aria-hidden="true" />
            )}
          </button>
          <button
            type="button"
            onClick={onPrimaryAction}
            className="cursor-pointer whitespace-nowrap shrink-0 rounded-lg border border-[#144B32] bg-[#1E6B47] px-4 py-2 text-sm font-semibold text-[#FCF9F2] transition-colors duration-150 hover:bg-[#175538] active:bg-[#12422B] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B8861B] focus-visible:ring-offset-2"
          >
            {primaryLabel}
          </button>
        </div>
      </div>
    </header>
  );
}
