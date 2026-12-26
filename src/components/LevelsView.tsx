import { useState } from 'react';
import { CheckCircle2, Star } from 'lucide-react';
import { getTemple } from '../git/temples';
import type { PlayerProgress, PuzzleLevel } from '../types/git';
import { CommitGraph } from './CommitGraph';
import { TriforceEmblem } from './TriforceEmblem';

interface LevelsViewProps {
  levels: PuzzleLevel[];
  progress: PlayerProgress;
  currentLevelId: string;
  onSelectLevel: (levelId: string) => void;
}

export function LevelsView({ levels, progress, currentLevelId, onSelectLevel }: LevelsViewProps) {
  const [templeFilter, setTempleFilter] = useState<number | 'all'>('all');

  const chapters = Array.from(
    new Map(levels.map((l) => [l.chapterNumber, l.chapter])).entries()
  ).sort(([a], [b]) => a - b);

  const solvedCount = levels.filter((l) => progress.levels[l.id]?.solved).length;
  const totalStars = levels.reduce((acc, l) => acc + (progress.levels[l.id]?.stars ?? 0), 0);
  const maxStars = levels.length * 3;

  const clearedTemples = new Set<number>();
  for (const [chapNum] of chapters) {
    const chapLevels = levels.filter((l) => l.chapterNumber === chapNum);
    if (chapLevels.every((l) => progress.levels[l.id]?.solved)) {
      clearedTemples.add(chapNum);
    }
  }

  const visibleChapters =
    templeFilter === 'all' ? chapters : chapters.filter(([num]) => num === templeFilter);

  return (
    <main className="mx-auto w-full max-w-[1280px] px-4 py-8 sm:px-6 lg:px-8">
      {/* Header & Triforce Progress */}
      <div className="flex flex-col gap-6 border-b border-[#C2D4E4] pb-8 md:flex-row md:items-end md:justify-between">
        <div>
          <h1
            className="font-display text-3xl font-bold tracking-wide text-[#152431] sm:text-4xl"
            style={{ textWrap: 'balance' }}
          >
            The Four Sacred Temples
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#4A6073] sm:text-base">
            Conquer the Forest, Fire, Water, and Time Temples by solving each branch trial to unite the golden Triforce.
          </p>
          <div className="mt-4 flex flex-wrap items-center gap-3 text-sm text-[#4A6073] tabular-nums">
            <span>
              <strong className="font-semibold text-[#152431]">{solvedCount}</strong> / {levels.length} trials solved
            </span>
            <span aria-hidden="true" className="text-[#9EB7CE]">·</span>
            <span>
              <strong className="font-semibold text-[#152431]">{totalStars}</strong> / {maxStars} stars
            </span>
            <span aria-hidden="true" className="text-[#9EB7CE]">·</span>
            <span>
              <strong className="font-semibold text-[#152431]">{progress.xp}</strong> XP
            </span>
          </div>
        </div>

        <div className="flex flex-col items-start gap-4 md:items-end">
          <TriforceEmblem clearedTemples={clearedTemples} size="md" />

          {/* Temple filter segmented control */}
          <div
            className="inline-flex items-center gap-1 rounded-lg border border-[#C2D4E4] bg-[#E4EDF5]/90 p-1 backdrop-blur-sm"
            role="tablist"
            aria-label="Filter puzzles by temple"
          >
            <button
              type="button"
              role="tab"
              aria-selected={templeFilter === 'all'}
              onClick={() => setTempleFilter('all')}
              className={`cursor-pointer whitespace-nowrap shrink-0 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors ${
                templeFilter === 'all'
                  ? 'bg-[#F8FBFE] text-[#152431] shadow-sm'
                  : 'text-[#4A6073] hover:text-[#152431]'
              }`}
            >
              All
            </button>
            {chapters.map(([num, name]) => (
              <button
                key={num}
                type="button"
                role="tab"
                aria-selected={templeFilter === num}
                onClick={() => setTempleFilter(num)}
                className={`cursor-pointer whitespace-nowrap shrink-0 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors ${
                  templeFilter === num
                    ? 'bg-[#F8FBFE] text-[#152431] shadow-sm'
                    : 'text-[#4A6073] hover:text-[#152431]'
                }`}
              >
                {name.replace('Temple of ', '').replace(' Temple', '')}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Temple sections with painted banners */}
      <div className="mt-10 space-y-12">
        {visibleChapters.map(([chapNum]) => {
          const temple = getTemple(chapNum);
          const chapLevels = levels.filter((l) => l.chapterNumber === chapNum);
          const chapSolved = chapLevels.filter((l) => progress.levels[l.id]?.solved).length;
          const isCleared = chapSolved === chapLevels.length;

          return (
            <section key={chapNum}>
              {/* Official Workshop Temple Banner */}
              <div
                className={`relative w-full overflow-hidden rounded-xl border border-[#9EB7CE] bg-gradient-to-r shadow-sm ${temple.bannerGradient}`}
              >
                <div className="flex flex-wrap items-center justify-between gap-5 p-6 sm:p-7">
                  <div>
                    <p className="text-xs font-medium tracking-wider text-amber-200 tabular-nums">
                      Temple {chapNum} · {temple.relicName}
                    </p>
                    <h2 className="mt-1 font-display text-2xl sm:text-3xl font-bold text-[#F8FBFE]">
                      {temple.name}
                    </h2>
                    <p className="mt-1 text-xs sm:text-sm text-slate-200">
                      {temple.subtitle}
                    </p>
                  </div>
                  <div className="flex flex-col items-start sm:items-end gap-2">
                    <img
                      src={temple.logoSrc}
                      alt={temple.logoAlt}
                      className="h-8 sm:h-9 w-auto object-contain opacity-95"
                      referrerPolicy="no-referrer"
                    />
                    <span className="text-xs font-semibold text-amber-200 tabular-nums">
                      {isCleared ? 'Relic Claimed' : `${chapSolved} / ${chapLevels.length} trials cleared`}
                    </span>
                  </div>
                </div>
              </div>

              <div className="mt-5 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
                {chapLevels.map((lvl) => {
                  const lp = progress.levels[lvl.id];
                  const isCurrent = lvl.id === currentLevelId;
                  const stars = lp?.stars ?? 0;

                  return (
                    <button
                      key={lvl.id}
                      type="button"
                      onClick={() => onSelectLevel(lvl.id)}
                      className={`group flex cursor-pointer flex-col overflow-hidden rounded-xl border bg-[#F8FBFE]/95 text-left backdrop-blur-sm transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B8861B] ${
                        isCurrent
                          ? 'border-[#C8931E] shadow-sm'
                          : 'border-[#C2D4E4] hover:-translate-y-0.5 hover:border-[#8EB1CC] hover:shadow-md'
                      }`}
                    >
                      {/* Miniature target graph preview */}
                      <div className="w-full border-b border-[#D5E2EE]">
                        <CommitGraph state={lvl.targetState} templeNumber={lvl.chapterNumber} mini interactive={false} />
                      </div>

                      <div className="flex flex-1 flex-col p-5">
                        <div className="flex items-center justify-between gap-2 text-xs text-[#60778B] tabular-nums">
                          <span>
                            {String(lvl.number).padStart(2, '0')} · Par {lvl.par} · {lvl.xp} XP
                          </span>
                          <div className="flex items-center gap-0.5" aria-label={`${stars} of 3 stars`}>
                            {[1, 2, 3].map((idx) => (
                              <Star
                                key={idx}
                                className={`h-3.5 w-3.5 ${
                                  idx <= stars
                                    ? 'fill-[#D99B16] text-[#B8800E]'
                                    : 'text-[#C2D4E4]'
                                }`}
                                aria-hidden="true"
                              />
                            ))}
                          </div>
                        </div>

                        <h3 className="mt-2 font-display text-lg font-bold text-[#152431] group-hover:text-[#1B5E6B]">
                          {lvl.title}
                        </h3>
                        <p className="mt-1 flex-1 text-sm leading-relaxed text-[#4A6073]">
                          {lvl.summary}
                        </p>

                        <div className="mt-4 flex items-center justify-between border-t border-[#D5E2EE] pt-3 text-xs tabular-nums">
                          {lp?.solved ? (
                            <span className="inline-flex items-center gap-1.5 font-semibold text-[#1B5E6B]">
                              <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                              Cleared in {lp.bestMoves}
                            </span>
                          ) : (
                            <span className="font-medium text-[#60778B]">
                              {isCurrent ? 'Current trial' : 'Unsealed'}
                            </span>
                          )}
                          <span className="font-mono text-[#60778B]">
                            {lvl.unlockedCommands.slice(0, 2).join(', ')}
                          </span>
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>
          );
        })}
      </div>
    </main>
  );
}
