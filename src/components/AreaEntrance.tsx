import { useEffect } from 'react';

export interface AreaEntranceData {
  key: number;
  eyebrow: string;
  title: string;
  subtitle?: string;
  accentColor?: string;
}

interface AreaEntranceProps {
  area: AreaEntranceData | null;
  onComplete: (key: number) => void;
}

/**
 * Non-blocking Zelda-inspired area arrival title card with sweeping gold filigree rules.
 */
export function AreaEntrance({ area, onComplete }: AreaEntranceProps) {
  useEffect(() => {
    if (!area) return;
    const timer = window.setTimeout(() => {
      onComplete(area.key);
    }, 2550);
    return () => window.clearTimeout(timer);
  }, [area, onComplete]);

  if (!area) return null;

  const accent = area.accentColor ?? '#D4A12A';

  return (
    <div
      key={area.key}
      aria-live="polite"
      aria-atomic="true"
      className="animate-zelda-area pointer-events-none fixed inset-x-0 top-[18%] sm:top-[22%] z-40 flex items-center justify-center px-4"
    >
      <div
        className="relative flex w-full max-w-2xl flex-col items-center px-6 py-5 sm:px-10 sm:py-6 text-center"
        style={{
          background:
            'radial-gradient(ellipse at center, rgba(11, 18, 14, 0.88) 0%, rgba(11, 18, 14, 0.62) 55%, rgba(11, 18, 14, 0) 100%)',
        }}
      >
        {/* Top gold filigree divider with diamond crest */}
        <div className="animate-zelda-rule relative flex w-full max-w-md items-center justify-center gap-3">
          <span
            className="h-px flex-1"
            style={{
              background: `linear-gradient(90deg, transparent 0%, ${accent} 65%, #F6D87B 100%)`,
            }}
          />
          <svg
            width="14"
            height="12"
            viewBox="0 0 14 12"
            fill="none"
            aria-hidden="true"
            className="shrink-0 drop-shadow-[0_0_6px_rgba(246,216,123,0.75)]"
          >
            <path d="M7 0.5L13 11H1L7 0.5Z" fill="#E9B83E" stroke="#FFF2BD" strokeWidth="0.7" />
          </svg>
          <span
            className="h-px flex-1"
            style={{
              background: `linear-gradient(270deg, transparent 0%, ${accent} 65%, #F6D87B 100%)`,
            }}
          />
        </div>

        {/* Area text */}
        <div className="animate-zelda-title mt-3 flex flex-col items-center">
          <span className="text-[11px] sm:text-xs font-semibold uppercase tracking-[0.26em] text-amber-200/95 drop-shadow-[0_1px_4px_rgba(0,0,0,0.9)]">
            {area.eyebrow}
          </span>
          <h2
            className="mt-1.5 font-display text-3xl sm:text-5xl font-bold text-[#FDF7E7]"
            style={{
              textShadow: '0 2px 14px rgba(0, 0, 0, 0.85), 0 0 24px rgba(212, 161, 42, 0.35)',
            }}
          >
            {area.title}
          </h2>
          {area.subtitle && (
            <p className="mt-1.5 text-xs sm:text-sm font-medium text-amber-100/85 drop-shadow-[0_1px_3px_rgba(0,0,0,0.9)]">
              {area.subtitle}
            </p>
          )}
        </div>

        {/* Bottom gold filigree divider */}
        <div className="animate-zelda-rule mt-3.5 flex w-full max-w-sm items-center justify-center">
          <span
            className="h-px w-full"
            style={{
              background: `linear-gradient(90deg, transparent 0%, ${accent} 25%, #F6D87B 50%, ${accent} 75%, transparent 100%)`,
            }}
          />
        </div>
      </div>
    </div>
  );
}
