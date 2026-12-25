interface TriforceEmblemProps {
  /** Which temples (1..4) have all puzzles solved */
  clearedTemples: Set<number>;
  size?: 'sm' | 'md' | 'lg';
  dark?: boolean;
  showCaption?: boolean;
}

export function TriforceEmblem({
  clearedTemples,
  size = 'md',
  dark = false,
  showCaption = true,
}: TriforceEmblemProps) {
  const forest = clearedTemples.has(1); // Bottom-right: Courage
  const fire = clearedTemples.has(2);   // Top: Power
  const water = clearedTemples.has(3);  // Bottom-left: Wisdom
  const time = clearedTemples.has(4);   // Sacred seal aura

  const dim = size === 'sm' ? 40 : size === 'lg' ? 88 : 56;
  const clearedCount = clearedTemples.size;
  const allCleared = clearedCount === 4;

  const goldFill = '#EAB308';
  const goldDeep = '#C28A14';
  const emptyFill = dark ? '#1E293B' : '#E7E0CE';
  const emptyStroke = dark ? '#475569' : '#B8A882';

  return (
    <div className="inline-flex items-center gap-3">
      <svg
        width={dim}
        height={Math.round(dim * 0.9)}
        viewBox="0 0 120 108"
        role="img"
        aria-label={`Triforce progress: ${clearedCount} of 4 temples cleared`}
        className="shrink-0"
      >
        {/* Subtle outer seal when Temple of Time (Chapter 4) is conquered */}
        {time && (
          <polygon
            points="60,2 118,104 2,104"
            fill={allCleared ? '#FEF08A' : 'none'}
            fillOpacity={allCleared ? 0.25 : 0}
            stroke={goldDeep}
            strokeWidth={allCleared ? 2.5 : 1.5}
            strokeDasharray={allCleared ? undefined : '5 3'}
          />
        )}

        {/* Top: Fire Temple — Power */}
        <polygon
          points="60,10 86,54 34,54"
          fill={fire ? goldFill : emptyFill}
          stroke={fire ? goldDeep : emptyStroke}
          strokeWidth={2.2}
          strokeLinejoin="round"
        />

        {/* Bottom-left: Water Temple — Wisdom */}
        <polygon
          points="34,54 60,98 8,98"
          fill={water ? goldFill : emptyFill}
          stroke={water ? goldDeep : emptyStroke}
          strokeWidth={2.2}
          strokeLinejoin="round"
        />

        {/* Bottom-right: Forest Temple — Courage */}
        <polygon
          points="86,54 112,98 60,98"
          fill={forest ? goldFill : emptyFill}
          stroke={forest ? goldDeep : emptyStroke}
          strokeWidth={2.2}
          strokeLinejoin="round"
        />
      </svg>

      {showCaption && (
        <div className="text-left leading-tight">
          <div className={`text-xs font-semibold ${dark ? 'text-amber-300' : 'text-[#8C6214]'}`}>
            {allCleared ? 'Triforce Complete' : 'Triforce Relics'}
          </div>
          <div className={`mt-0.5 text-xs tabular-nums ${dark ? 'text-slate-300' : 'text-[#4B554E]'}`}>
            {clearedCount} / 4 temples cleared
          </div>
        </div>
      )}
    </div>
  );
}
