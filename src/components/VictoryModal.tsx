import { Star, ArrowRight, RotateCcw } from 'lucide-react';
import { getTemple, GITHUB_WORKSHOP_ICON_SRC } from '../git/temples';
import type { PuzzleLevel } from '../types/git';
import { TriforceEmblem } from './TriforceEmblem';

interface VictoryModalProps {
  level: PuzzleLevel;
  moves: number;
  stars: number;
  earnedXp: number;
  hasNextLevel: boolean;
  clearedTemples: Set<number>;
  templeJustCleared: boolean;
  allTemplesCleared?: boolean;
  onNext: () => void;
  onReplay: () => void;
  onViewLevels: () => void;
}

export function VictoryModal({
  level,
  moves,
  stars,
  earnedXp,
  hasNextLevel,
  clearedTemples,
  templeJustCleared,
  allTemplesCleared = false,
  onNext,
  onReplay,
  onViewLevels,
}: VictoryModalProps) {
  const temple = getTemple(level.chapterNumber);
  const verdict = allTemplesCleared
    ? 'The Golden Triforce is united!'
    : templeJustCleared
    ? `${temple.relicName} awakened!`
    : stars === 3
    ? 'Mastery — at or under par'
    : stars === 2
    ? 'Well fought — within two moves of par'
    : 'Trial cleared';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0C1410]/60 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="victory-title"
    >
      <div className="animate-panel-rise w-full max-w-md overflow-hidden rounded-2xl border-2 border-[#C89B2B] bg-[#FCF9F2] shadow-2xl">
        {/* Temple header banner with official workshop logo */}
        <div
          className={`flex items-center justify-between gap-4 bg-gradient-to-r ${temple.bannerGradient} px-6 py-5`}
        >
          <div>
            <span className="text-xs font-semibold tracking-wider text-amber-200">
              {temple.name}
            </span>
            <div className="mt-1">
              <img
                src={temple.logoSrc}
                alt={temple.logoAlt}
                className="h-7 w-auto object-contain opacity-95"
                referrerPolicy="no-referrer"
              />
            </div>
          </div>
          <img
            src={GITHUB_WORKSHOP_ICON_SRC}
            alt="GitHub Workshop icon"
            className="h-12 w-12 rounded-xl border border-amber-300/60 object-contain shadow-md shrink-0"
            referrerPolicy="no-referrer"
          />
        </div>

        <div className="p-6">
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-1" aria-label={`Earned ${stars} out of 3 stars`}>
              {[1, 2, 3].map((idx) => (
                <Star
                  key={idx}
                  className={`h-6 w-6 ${
                    idx <= stars ? 'fill-[#D99B16] text-[#B8800E]' : 'text-[#DFD5BC]'
                  }`}
                  aria-hidden="true"
                />
              ))}
            </div>
            <TriforceEmblem clearedTemples={clearedTemples} size="sm" showCaption={false} />
          </div>

          <h2 id="victory-title" className="mt-3 font-display text-2xl font-bold text-[#18211C]">
            {level.title} Cleared
          </h2>
          <p className="mt-1 text-sm font-medium text-[#7B5A12]">{verdict}</p>

          {/* Numeric summary row */}
          <div className="mt-5 grid grid-cols-3 gap-4 border-y border-[#E5DCC5] py-4 text-center tabular-nums">
            <div>
              <div className="text-xs text-[#646F66]">Moves</div>
              <div className="mt-0.5 font-display text-2xl font-bold text-[#18211C]">{moves}</div>
            </div>
            <div>
              <div className="text-xs text-[#646F66]">Par</div>
              <div className="mt-0.5 font-display text-2xl font-bold text-[#18211C]">{level.par}</div>
            </div>
            <div>
              <div className="text-xs text-[#646F66]">XP</div>
              <div className="mt-0.5 font-display text-2xl font-bold text-[#1E6B47]">+{earnedXp}</div>
            </div>
          </div>

          {/* Takeaway */}
          <div className="mt-5 rounded-lg border border-[#E5DCC5] bg-[#F4EFE2] p-4">
            <div className="text-xs font-semibold text-[#18211C]">Sage wisdom</div>
            <p className="mt-1 text-sm leading-relaxed text-[#4F5A52]">{level.takeaway}</p>
          </div>

          {/* Actions */}
          <div className="mt-6 flex flex-col gap-2.5 sm:flex-row">
            <button
              type="button"
              onClick={hasNextLevel ? onNext : onViewLevels}
              className="flex flex-1 cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-lg border border-[#144B32] bg-[#1E6B47] px-4 py-2.5 text-sm font-semibold text-[#FCF9F2] transition-colors hover:bg-[#175538] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B8861B] focus-visible:ring-offset-2"
            >
              <span>{hasNextLevel ? 'Next Trial' : 'View Temples'}</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={onReplay}
              className="flex cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-lg border border-[#D8CCB0] bg-[#FCF9F2] px-4 py-2.5 text-sm font-semibold text-[#3C4740] transition-colors hover:bg-[#F1EAD9] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B8861B] focus-visible:ring-offset-2"
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              <span>Replay</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
