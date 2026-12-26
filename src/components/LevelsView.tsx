import { useEffect, useState } from 'react';
import { ArrowRight, CheckCircle2, Star } from 'lucide-react';
import { getTemple } from '../git/temples';
import type { PlayerProgress, PuzzleLevel } from '../types/git';
import { CommitGraph } from './CommitGraph';
import { HyruleMap } from './HyruleMap';
import { TriforceEmblem } from './TriforceEmblem';

interface LevelsViewProps {
  levels: PuzzleLevel[];
  progress: PlayerProgress;
  currentLevelId: string;
  onSelectLevel: (levelId: string) => void;
}

export function LevelsView({ levels, progress, currentLevelId, onSelectLevel }: LevelsViewProps) {
  const initialLevel = levels.find((l) => l.id === currentLevelId) ?? levels[0];
  const [templeFilter, setTempleFilter] = useState<number | 'all'>('all');
  const [selectedTemple, setSelectedTemple] = useState<number>(initialLevel.chapterNumber);
  const [selectedLevelId, setSelectedLevelId] = useState<string>(initialLevel.id);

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

  useEffect(() => {
    if (templeFilter !== 'all') {
      setSelectedTemple(templeFilter);
      const firstInTemple = levels.find((l) => l.chapterNumber === templeFilter);
      if (firstInTemple) {
        setSelectedLevelId((prev) => {
          const prevLevel = levels.find((l) => l.id === prev);
          return prevLevel?.chapterNumber === templeFilter ? prev : firstInTemple.id;
        });
      }
    }
  }, [templeFilter, levels]);

  const activeTemple = getTemple(selectedTemple);
  const activeTempleLevels = levels.filter((l) => l.chapterNumber === selectedTemple);
  const activeTempleSolved = activeTempleLevels.filter((l) => progress.levels[l.id]?.solved).length;
  const activeTempleCleared = activeTempleSolved === activeTempleLevels.length;

  const selectedLevel =
    levels.find((l) => l.id === selectedLevelId) ??
    activeTempleLevels[0] ??
    levels[0];
  const selectedLevelProgress = progress.levels[selectedLevel.id];

  function handleSelectTemple(chapterNumber: number) {
    setSelectedTemple(chapterNumber);
    const matchesCurrent = levels.find(
      (l) => l.id === selectedLevelId && l.chapterNumber === chapterNumber
    );
    if (!matchesCurrent) {
      const firstUnsolved = levels.find(
        (l) => l.chapterNumber === chapterNumber && !progress.levels[l.id]?.solved
      );
      const fallback = levels.find((l) => l.chapterNumber === chapterNumber);
      if (firstUnsolved) setSelectedLevelId(firstUnsolved.id);
      else if (fallback) setSelectedLevelId(fallback.id);
    }
  }

  return (
    <main className="relative z-10 mx-auto w-full max-w-[1360px] px-4 py-8 sm:px-6 lg:px-8">
      {/* Header & Triforce Progress */}
      <div className="flex flex-col gap-6 border-b border-[#C2D4E4] pb-7 md:flex-row md:items-end md:justify-between">
        <div>
          <h1
            className="font-display text-3xl font-bold tracking-wide text-[#152431] sm:text-4xl"
            style={{ textWrap: 'balance' }}
          >
            Map of Hyrule
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#4A6073] sm:text-base">
            Explore the four snowbound regions, choose a sanctuary or trial shrine on the map, and unite the golden Triforce.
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

          {/* Region filter segmented control */}
          <div
            className="inline-flex flex-wrap items-center gap-1 rounded-lg border border-[#C2D4E4] bg-[#E4EDF5]/90 p-1 backdrop-blur-sm"
            role="tablist"
            aria-label="Highlight region on map"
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
              All Regions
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

      {/* Main Map + Sanctuary Inspector Split */}
      <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_390px] items-start">
        <HyruleMap
          levels={levels}
          progress={progress}
          currentLevelId={currentLevelId}
          selectedTemple={selectedTemple}
          selectedLevelId={selectedLevel.id}
          templeFilter={templeFilter}
          clearedTemples={clearedTemples}
          onSelectTemple={handleSelectTemple}
          onSelectLevel={(id) => setSelectedLevelId(id)}
          onEnterLevel={onSelectLevel}
        />

        {/* Selected Sanctuary & Shrine Inspector */}
        <aside className="overflow-hidden rounded-2xl border border-[#C2D4E4] bg-[#F8FBFE]/95 shadow-sm backdrop-blur-sm">
          {/* Official Workshop Sanctuary Header */}
          <div className={`bg-gradient-to-r ${activeTemple.bannerGradient} p-5`}>
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-medium tracking-wider text-amber-200 tabular-nums">
                  Temple {activeTemple.chapterNumber} · {activeTemple.relicName}
                </p>
                <h2 className="mt-1 font-display text-2xl font-bold text-[#F8FBFE]">
                  {activeTemple.name}
                </h2>
                <p className="mt-1 text-xs text-slate-200">
                  {activeTempleCleared
                    ? 'Relic claimed'
                    : `${activeTempleSolved} of ${activeTempleLevels.length} trials cleared`}
                </p>
              </div>
              <img
                src={activeTemple.logoSrc}
                alt={activeTemple.logoAlt}
                className="h-7 w-auto shrink-0 object-contain opacity-95"
                referrerPolicy="no-referrer"
              />
            </div>
          </div>

          {/* Selected Trial Preview */}
          <div className="p-5">
            <div className="flex items-center justify-between gap-2 text-xs text-[#60778B] tabular-nums">
              <span>
                Trial {String(selectedLevel.number).padStart(2, '0')} · Par {selectedLevel.par} · {selectedLevel.xp} XP
              </span>
              <div
                className="flex items-center gap-0.5"
                aria-label={`${selectedLevelProgress?.stars ?? 0} of 3 stars`}
              >
                {[1, 2, 3].map((idx) => (
                  <Star
                    key={idx}
                    className={`h-3.5 w-3.5 ${
                      idx <= (selectedLevelProgress?.stars ?? 0)
                        ? 'fill-[#D99B16] text-[#B8800E]'
                        : 'text-[#C2D4E4]'
                    }`}
                    aria-hidden="true"
                  />
                ))}
              </div>
            </div>

            <h3 className="mt-1.5 font-display text-xl font-bold text-[#152431]">
              {selectedLevel.title}
            </h3>
            <p className="mt-1 text-sm leading-relaxed text-[#4A6073]">
              {selectedLevel.summary}
            </p>

            <div className="mt-4 overflow-hidden rounded-lg border border-[#C2D4E4]">
              <CommitGraph
                state={selectedLevel.targetState}
                templeNumber={selectedLevel.chapterNumber}
                mini
                interactive={false}
              />
            </div>

            <div className="mt-3 flex items-center justify-between gap-3 text-xs text-[#60778B]">
              <span className="font-mono truncate">
                {selectedLevel.unlockedCommands.slice(0, 3).join(', ')}
              </span>
              {selectedLevelProgress?.solved && (
                <span className="inline-flex shrink-0 items-center gap-1 font-semibold text-[#1B5E6B] tabular-nums">
                  <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                  Best {selectedLevelProgress.bestMoves}
                </span>
              )}
            </div>

            <button
              type="button"
              onClick={() => onSelectLevel(selectedLevel.id)}
              className="mt-4 flex w-full cursor-pointer items-center justify-center gap-2 rounded-lg border border-[#123E47] bg-[#1B5E6B] px-5 py-2.5 text-sm font-semibold text-[#F8FBFE] transition-colors hover:bg-[#154C57] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1B5E6B]"
            >
              <span>{selectedLevelProgress?.solved ? 'Replay Trial' : 'Play Trial'}</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          {/* Temple Trial Route List (clean hairline dividers, no card soup) */}
          <div className="border-t border-[#D5E2EE] bg-[#EDF4FA]/65">
            {activeTempleLevels.map((lvl) => {
              const lp = progress.levels[lvl.id];
              const isSelected = lvl.id === selectedLevel.id;
              return (
                <button
                  key={lvl.id}
                  type="button"
                  onClick={() => setSelectedLevelId(lvl.id)}
                  className={`flex w-full cursor-pointer items-center justify-between gap-3 border-b border-[#D5E2EE] last:border-b-0 px-5 py-3 text-left transition-colors ${
                    isSelected ? 'bg-[#E7F3F5]' : 'hover:bg-[#E4EDF5]/80'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs font-semibold text-[#60778B] tabular-nums">
                        {String(lvl.number).padStart(2, '0')}
                      </span>
                      <span className="truncate text-sm font-semibold text-[#152431]">
                        {lvl.title}
                      </span>
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-1.5 text-xs tabular-nums">
                    {lp?.solved ? (
                      <span className="inline-flex items-center gap-1 font-semibold text-[#1B5E6B]">
                        <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                        {lp.stars}★
                      </span>
                    ) : (
                      <span className="text-[#60778B]">Par {lvl.par}</span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </aside>
      </div>
    </main>
  );
}
