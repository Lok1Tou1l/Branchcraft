import { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';

interface NaviHintButtonProps {
  levelId: string;
  hints: [string, string, string];
  hintsRevealed: number;
  onRevealNext: () => void;
  onPlaySound: () => void;
}

/** Safely renders text with backticked inline code segments without raw HTML injection. */
function NaviInlineText({ text }: { text: string }) {
  const parts = text.split(/(`[^`]+`)/g);
  return (
    <>
      {parts.map((part, idx) => {
        if (part.startsWith('`') && part.endsWith('`')) {
          return (
            <code
              key={idx}
              className="rounded bg-cyan-950/90 border border-cyan-400/30 px-1.5 py-0.5 font-mono text-[0.88em] font-medium text-cyan-200"
            >
              {part.slice(1, -1)}
            </code>
          );
        }
        return <span key={idx}>{part}</span>;
      })}
    </>
  );
}

/**
 * Floating Zelda Navi fairy button with a conversation bubble that reveals progressive hints.
 */
export function NaviHintButton({
  levelId,
  hints,
  hintsRevealed,
  onRevealNext,
  onPlaySound,
}: NaviHintButtonProps) {
  const [open, setOpen] = useState(false);
  const [activeHintIdx, setActiveHintIdx] = useState(0);

  // Close & reset bubble when changing trials
  useEffect(() => {
    setOpen(false);
    setActiveHintIdx(0);
  }, [levelId]);

  // Keep active index within revealed range
  useEffect(() => {
    if (hintsRevealed > 0 && activeHintIdx >= hintsRevealed) {
      setActiveHintIdx(hintsRevealed - 1);
    }
  }, [hintsRevealed, activeHintIdx]);

  function handleNaviClick() {
    if (open) {
      setOpen(false);
      return;
    }

    onPlaySound();
    if (hintsRevealed === 0) {
      onRevealNext();
      setActiveHintIdx(0);
    } else {
      setActiveHintIdx(hintsRevealed - 1);
    }
    setOpen(true);
  }

  function handleRevealNext() {
    if (hintsRevealed >= 3) return;
    onPlaySound();
    const nextIdx = hintsRevealed;
    onRevealNext();
    setActiveHintIdx(nextIdx);
  }

  const displayIdx = Math.max(0, Math.min(hints.length - 1, activeHintIdx));
  const currentHint = hints[displayIdx];
  const hasMoreHints = hintsRevealed < hints.length;

  return (
    <div className="fixed bottom-5 right-5 z-40 flex flex-col items-end">
      {/* Zelda conversation bubble */}
      {open && (
        <div
          role="dialog"
          aria-label="Navi hint conversation"
          className="animate-navi-bubble relative mb-3 w-[min(320px,calc(100vw-2.5rem))] rounded-2xl border-2 border-[#67D8F5]/85 bg-[#0F171A]/95 p-4 text-[#F3F8FA] shadow-[0_12px_32px_rgba(0,0,0,0.48),0_0_18px_rgba(56,189,248,0.22)] backdrop-blur-sm"
        >
          {/* Header */}
          <div className="flex items-start justify-between gap-2 border-b border-cyan-300/20 pb-2">
            <div className="flex items-baseline gap-2">
              <span className="font-display text-xs font-bold uppercase tracking-[0.2em] text-cyan-200">
                Navi
              </span>
              <span className="text-[11px] italic text-cyan-100/75">
                &ldquo;Hey, listen!&rdquo;
              </span>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close Navi hint bubble"
              className="flex h-6 w-6 cursor-pointer items-center justify-center rounded-md text-cyan-100/70 transition-colors hover:bg-cyan-400/15 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>

          {/* Hint text */}
          <p className="mt-3 text-sm leading-relaxed text-slate-100">
            <NaviInlineText text={currentHint} />
          </p>

          {/* Footer controls */}
          <div className="mt-4 flex items-center justify-between gap-2 border-t border-cyan-300/15 pt-3">
            <div className="flex items-center gap-1.5">
              {hintsRevealed > 1 && (
                <>
                  <button
                    type="button"
                    onClick={() => setActiveHintIdx((i) => Math.max(0, i - 1))}
                    disabled={displayIdx === 0}
                    aria-label="Previous hint"
                    className="flex h-6 w-6 cursor-pointer items-center justify-center rounded border border-cyan-300/30 text-cyan-100 hover:border-cyan-300/70 disabled:cursor-not-allowed disabled:opacity-35"
                  >
                    <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveHintIdx((i) => Math.min(hintsRevealed - 1, i + 1))}
                    disabled={displayIdx >= hintsRevealed - 1}
                    aria-label="Next unlocked hint"
                    className="flex h-6 w-6 cursor-pointer items-center justify-center rounded border border-cyan-300/30 text-cyan-100 hover:border-cyan-300/70 disabled:cursor-not-allowed disabled:opacity-35"
                  >
                    <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </>
              )}
              <span className="text-[11px] font-medium text-cyan-200/80 tabular-nums">
                Hint {displayIdx + 1} / {hints.length}
              </span>
            </div>

            {hasMoreHints ? (
              <button
                type="button"
                onClick={handleRevealNext}
                className="cursor-pointer whitespace-nowrap rounded-lg border border-amber-300/60 bg-[#C8931E] px-3 py-1.5 text-xs font-bold text-[#14110A] transition-colors hover:bg-[#DAA42A] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300"
              >
                Next hint
              </button>
            ) : (
              <span className="text-[11px] text-amber-200/80">All hints shown</span>
            )}
          </div>

          {/* Speech tail pointing down to Navi */}
          <span
            aria-hidden="true"
            className="absolute -bottom-[9px] right-6 h-4 w-4 rotate-45 border-b-2 border-r-2 border-[#67D8F5]/85 bg-[#0F171A]"
          />
        </div>
      )}

      {/* Floating Navi Fairy Button */}
      <button
        type="button"
        onClick={handleNaviClick}
        aria-label={open ? 'Hide Navi hint bubble' : 'Ask Navi for a hint'}
        title={open ? 'Hide Navi hint' : 'Hey, listen! Click Navi for a hint'}
        className="animate-navi-float group relative flex h-16 w-16 cursor-pointer items-center justify-center rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300 focus-visible:ring-offset-2 focus-visible:ring-offset-[#EEF4F9]"
      >
        {/* Subtle pulse ring when no hints have been opened yet */}
        {!open && hintsRevealed === 0 && (
          <span
            aria-hidden="true"
            className="absolute inset-1 rounded-full bg-cyan-400/25 animate-ping"
            style={{ animationDuration: '2.6s' }}
          />
        )}

        {/* Ambient fairy halo */}
        <span
          aria-hidden="true"
          className="absolute inset-0 rounded-full bg-[radial-gradient(circle,rgba(125,211,252,0.55)_0%,rgba(14,165,233,0.22)_48%,transparent_72%)] transition-transform duration-200 group-hover:scale-110"
        />

        {/* Handcrafted SVG Navi Sprite */}
        <svg
          width="58"
          height="58"
          viewBox="0 0 64 64"
          fill="none"
          aria-hidden="true"
          className="relative z-10 drop-shadow-[0_0_8px_rgba(103,232,249,0.85)]"
        >
          <defs>
            <radialGradient id="naviCoreGrad" cx="42%" cy="38%" r="58%">
              <stop offset="0%" stopColor="#FFFFFF" />
              <stop offset="38%" stopColor="#CFFAFE" />
              <stop offset="72%" stopColor="#38BDF8" />
              <stop offset="100%" stopColor="#0284C7" />
            </radialGradient>
            <linearGradient id="naviWingGrad" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.95" />
              <stop offset="100%" stopColor="#BAE6FD" stopOpacity="0.45" />
            </linearGradient>
          </defs>

          {/* Left upper & lower wings */}
          <g className="animate-navi-wing-left">
            <path
              d="M27 30C20 20 9 14 7 19C5 24 14 31 26 32Z"
              fill="url(#naviWingGrad)"
              stroke="#E0F2FE"
              strokeWidth="1"
            />
            <path
              d="M26 34C18 35 10 41 12 45C14 48 21 43 27 36Z"
              fill="url(#naviWingGrad)"
              stroke="#E0F2FE"
              strokeWidth="0.9"
            />
          </g>

          {/* Right upper & lower wings */}
          <g className="animate-navi-wing-right">
            <path
              d="M37 30C44 20 55 14 57 19C59 24 50 31 38 32Z"
              fill="url(#naviWingGrad)"
              stroke="#E0F2FE"
              strokeWidth="1"
            />
            <path
              d="M38 34C46 35 54 41 52 45C50 48 43 43 37 36Z"
              fill="url(#naviWingGrad)"
              stroke="#E0F2FE"
              strokeWidth="0.9"
            />
          </g>

          {/* Tiny golden fairy dust sparkles */}
          <circle cx="15" cy="14" r="1.4" fill="#FEF08A" />
          <circle cx="51" cy="15" r="1.2" fill="#E0F2FE" />
          <circle cx="49" cy="49" r="1.3" fill="#FEF08A" />

          {/* Glowing blue fairy orb body */}
          <circle cx="32" cy="33" r="9.5" fill="url(#naviCoreGrad)" stroke="#E0F2FE" strokeWidth="1.2" />
          <circle cx="29" cy="29.5" r="2.6" fill="#FFFFFF" fillOpacity="0.9" />
        </svg>
      </button>
    </div>
  );
}
