import { useState } from 'react';
import { getTemple } from '../git/temples';
import type { PlayerProgress, PuzzleLevel } from '../types/git';

interface HyruleMapProps {
  levels: PuzzleLevel[];
  progress: PlayerProgress;
  currentLevelId: string;
  selectedTemple: number;
  selectedLevelId: string;
  templeFilter: number | 'all';
  clearedTemples: Set<number>;
  onSelectTemple: (chapterNumber: number) => void;
  onSelectLevel: (levelId: string) => void;
  onEnterLevel: (levelId: string) => void;
}

interface Point {
  x: number;
  y: number;
}

const TEMPLE_COORDS: Record<number, Point> = {
  1: { x: 215, y: 425 }, // Forest Temple (Kokiri Woods, SW)
  2: { x: 778, y: 162 }, // Fire Temple (Death Mountain, NE)
  3: { x: 752, y: 440 }, // Water Temple (Lake Hylia, SE)
  4: { x: 458, y: 158 }, // Temple of Time (Sacred Citadel, N-Center)
};

const LEVEL_COORDS: Record<number, Point> = {
  1: { x: 112, y: 472 },
  2: { x: 196, y: 522 },
  3: { x: 312, y: 478 },
  4: { x: 642, y: 196 },
  5: { x: 718, y: 262 },
  6: { x: 866, y: 222 },
  7: { x: 608, y: 440 },
  8: { x: 702, y: 526 },
  9: { x: 862, y: 486 },
  10: { x: 314, y: 216 },
  11: { x: 392, y: 116 },
  12: { x: 540, y: 112 },
};

/** Connecting hero paths across Hyrule */
const INTER_TEMPLE_PATHS: Array<{ from: number; to: number; d: string }> = [
  { from: 1, to: 2, d: 'M 312 478 Q 430 400 492 332 T 642 196' },
  { from: 2, to: 3, d: 'M 866 222 Q 905 320 822 372 Q 748 412 608 440' },
  { from: 3, to: 4, d: 'M 608 440 Q 475 375 415 292 T 314 216' },
];

const INTRA_TEMPLE_PATHS: Array<{ temple: number; d: string }> = [
  { temple: 1, d: 'M 112 472 Q 150 518 196 522 Q 258 524 312 478' },
  { temple: 2, d: 'M 642 196 Q 674 252 718 262 Q 802 272 866 222' },
  { temple: 3, d: 'M 608 440 Q 642 512 702 526 Q 790 540 862 486' },
  { temple: 4, d: 'M 314 216 Q 338 140 392 116 Q 466 86 540 112' },
];

const PINE_CLUSTERS: Array<{ x: number; y: number; s: number }> = [
  { x: 96, y: 392, s: 1.0 },
  { x: 132, y: 368, s: 0.9 },
  { x: 162, y: 404, s: 0.85 },
  { x: 266, y: 398, s: 0.9 },
  { x: 294, y: 424, s: 0.8 },
  { x: 86, y: 446, s: 0.85 },
  { x: 152, y: 478, s: 0.78 },
  { x: 256, y: 500, s: 0.82 },
  { x: 356, y: 442, s: 0.75 },
  { x: 244, y: 344, s: 0.88 },
];

function SnowPine({ x, y, s }: { x: number; y: number; s: number }) {
  return (
    <g transform={`translate(${x}, ${y}) scale(${s})`} aria-hidden="true">
      <ellipse cx="0" cy="14" rx="10" ry="3.2" fill="#8AA6BC" opacity="0.32" />
      <rect x="-2" y="8" width="4" height="6" fill="#4A5560" />
      <polygon points="0,-16 -10,2 10,2" fill="#234F43" />
      <polygon points="0,-16 -5,-6 5,-6" fill="#E9F2F8" opacity="0.92" />
      <polygon points="0,-6 -13,9 13,9" fill="#1C4238" />
      <polygon points="0,-6 -6.5,1 6.5,1" fill="#DCE9F3" opacity="0.72" />
    </g>
  );
}

function MountainPeak({
  x,
  y,
  w,
  h,
  base = '#5E768D',
  shade = '#42576B',
  snow = '#F3F8FC',
}: {
  x: number;
  y: number;
  w: number;
  h: number;
  base?: string;
  shade?: string;
  snow?: string;
}) {
  const half = w / 2;
  return (
    <g aria-hidden="true">
      <polygon points={`${x},${y - h} ${x - half},${y} ${x + half},${y}`} fill={base} />
      <polygon points={`${x},${y - h} ${x + half * 0.14},${y} ${x + half},${y}`} fill={shade} opacity="0.65" />
      <polygon
        points={`${x},${y - h} ${x - half * 0.34},${y - h * 0.56} ${x - half * 0.08},${y - h * 0.64} ${x + half * 0.08},${y - h * 0.53} ${x + half * 0.32},${y - h * 0.6}`}
        fill={snow}
        opacity="0.92"
      />
    </g>
  );
}

function TempleLandmarkGlyph({ chapterNumber, color, cleared }: { chapterNumber: number; color: string; cleared: boolean }) {
  const strokeColor = cleared ? '#C8931E' : color;
  if (chapterNumber === 1) {
    // Forest Sanctuary Emerald Arch
    return (
      <g aria-hidden="true">
        <path d="M -14 10 L -14 -4 Q 0 -18 14 -4 L 14 10 Z" fill="#F8FBFE" stroke={strokeColor} strokeWidth="2.4" />
        <polygon points="0,-10 -6,2 6,2" fill={color} />
        <rect x="-2" y="2" width="4" height="6" fill="#4A5560" />
      </g>
    );
  }
  if (chapterNumber === 2) {
    // Fire Temple Citadel Peak
    return (
      <g aria-hidden="true">
        <path d="M -15 10 L -9 -8 L -3 -2 L 0 -14 L 3 -2 L 9 -8 L 15 10 Z" fill="#F8FBFE" stroke={strokeColor} strokeWidth="2.4" />
        <circle cx="0" cy="2" r="4" fill="#D9532F" />
        <circle cx="0" cy="1" r="2" fill="#F9D56E" />
      </g>
    );
  }
  if (chapterNumber === 3) {
    // Water Temple Dome
    return (
      <g aria-hidden="true">
        <path d="M -14 10 L -14 -2 A 14 12 0 0 1 14 -2 L 14 10 Z" fill="#F8FBFE" stroke={strokeColor} strokeWidth="2.4" />
        <path d="M -7 2 Q -3.5 -3 0 2 T 7 2" fill="none" stroke={color} strokeWidth="2.2" strokeLinecap="round" />
        <circle cx="0" cy="-14" r="2.6" fill={strokeColor} />
      </g>
    );
  }
  // Temple of Time Spire
  return (
    <g aria-hidden="true">
      <path d="M -13 11 L -13 -3 L -5 -3 L 0 -17 L 5 -3 L 13 -3 L 13 11 Z" fill="#F8FBFE" stroke={strokeColor} strokeWidth="2.4" />
      <polygon points="0,-9 -4.5,-1 4.5,-1" fill="#D99B16" />
      <rect x="-3" y="2" width="6" height="9" fill={color} rx="1" />
    </g>
  );
}

export function HyruleMap({
  levels,
  progress,
  currentLevelId,
  selectedTemple,
  selectedLevelId,
  templeFilter,
  clearedTemples,
  onSelectTemple,
  onSelectLevel,
  onEnterLevel,
}: HyruleMapProps) {
  const [hoveredLevel, setHoveredLevel] = useState<PuzzleLevel | null>(null);
  const [hoveredTemple, setHoveredTemple] = useState<number | null>(null);

  const isDimmed = (chapter: number) => templeFilter !== 'all' && templeFilter !== chapter;

  return (
    <div className="relative overflow-hidden rounded-2xl border border-[#9EB7CE] bg-[#DCE8F3] shadow-sm">
      <svg
        viewBox="0 0 1000 620"
        role="img"
        aria-label="Interactive winter map of Hyrule showing four temples and twelve Git trials"
        className="block w-full h-auto select-none"
      >
        <defs>
          <radialGradient id="hyruleSnowBg" cx="48%" cy="46%" r="65%">
            <stop offset="0%" stopColor="#F1F6FB" />
            <stop offset="62%" stopColor="#DFEBF6" />
            <stop offset="100%" stopColor="#C4D7E8" />
          </radialGradient>

          <radialGradient id="forestGlow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#B8D9CB" stopOpacity="0.85" />
            <stop offset="100%" stopColor="#B8D9CB" stopOpacity="0" />
          </radialGradient>

          <radialGradient id="fireGlow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#EAC1B3" stopOpacity="0.78" />
            <stop offset="100%" stopColor="#EAC1B3" stopOpacity="0" />
          </radialGradient>

          <radialGradient id="waterGlow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#8CC1E4" stopOpacity="0.72" />
            <stop offset="100%" stopColor="#8CC1E4" stopOpacity="0" />
          </radialGradient>

          <radialGradient id="timeGlow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#C9C0E8" stopOpacity="0.72" />
            <stop offset="100%" stopColor="#C9C0E8" stopOpacity="0" />
          </radialGradient>

          <radialGradient id="volcanoEmber" cx="50%" cy="42%" r="58%">
            <stop offset="0%" stopColor="#FFD26A" />
            <stop offset="48%" stopColor="#E65D28" />
            <stop offset="100%" stopColor="#7A2414" stopOpacity="0" />
          </radialGradient>

          <linearGradient id="lakeIceGrad" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#83B9DC" />
            <stop offset="52%" stopColor="#5D9AC4" />
            <stop offset="100%" stopColor="#437DA8" />
          </linearGradient>

          <pattern id="hyruleGrid" width="80" height="80" patternUnits="userSpaceOnUse">
            <path d="M 80 0 L 0 0 0 80" fill="none" stroke="#89A9C5" strokeWidth="0.6" opacity="0.24" />
          </pattern>
        </defs>

        {/* Base frosted parchment canvas */}
        <rect x="0" y="0" width="1000" height="620" fill="url(#hyruleSnowBg)" />
        <rect x="20" y="20" width="960" height="580" fill="url(#hyruleGrid)" />

        {/* Subtle topographic contour rings */}
        <g fill="none" stroke="#96B2CA" strokeWidth="1" opacity="0.34" aria-hidden="true">
          <ellipse cx="470" cy="300" rx="430" ry="245" />
          <ellipse cx="470" cy="300" rx="355" ry="198" />
          <ellipse cx="470" cy="300" rx="265" ry="145" />
          <ellipse cx="470" cy="300" rx="165" ry="86" />
        </g>

        {/* Biome tinted terrain basins */}
        <ellipse cx="210" cy="450" rx="205" ry="135" fill="url(#forestGlow)" aria-hidden="true" />
        <ellipse cx="775" cy="188" rx="195" ry="145" fill="url(#fireGlow)" aria-hidden="true" />
        <ellipse cx="755" cy="455" rx="210" ry="135" fill="url(#waterGlow)" aria-hidden="true" />
        <ellipse cx="445" cy="162" rx="195" ry="118" fill="url(#timeGlow)" aria-hidden="true" />

        {/* Soft continental plateau shelf */}
        <path
          d="M 48 485 Q 58 345 148 260 Q 225 140 355 78 Q 520 40 675 66 Q 852 62 938 175 Q 966 320 926 485 Q 845 588 672 572 Q 492 560 356 575 Q 150 588 48 485 Z"
          fill="none"
          stroke="#7E9EB9"
          strokeWidth="1.5"
          strokeDasharray="6 6"
          opacity="0.45"
          aria-hidden="true"
        />

        {/* Frozen River from Northern Highlands to Lake Hylia */}
        <g aria-hidden="true">
          <path
            d="M 562 215 Q 520 280 572 330 Q 620 375 645 412"
            fill="none"
            stroke="#5D9AC4"
            strokeWidth="22"
            strokeLinecap="round"
            opacity="0.55"
          />
          <path
            d="M 562 215 Q 520 280 572 330 Q 620 375 645 412"
            fill="none"
            stroke="#BBE0F5"
            strokeWidth="8"
            strokeLinecap="round"
            opacity="0.72"
          />
          {/* Small timber/stone bridge over river */}
          <rect x="530" y="302" width="38" height="14" rx="3" transform="rotate(-24 549 309)" fill="#C9D8E6" stroke="#4D667D" strokeWidth="1.8" />
        </g>

        {/* Lake Hylia Frozen Basin (SE) */}
        <g aria-hidden="true" opacity={isDimmed(3) ? 0.35 : 1}>
          <path
            d="M 590 442 Q 610 385 712 378 Q 815 368 888 424 Q 932 478 866 534 Q 778 576 668 552 Q 572 522 590 442 Z"
            fill="url(#lakeIceGrad)"
            stroke="#36678C"
            strokeWidth="2"
            opacity="0.78"
          />
          <path
            d="M 622 446 Q 642 406 718 398 Q 802 392 858 432 Q 890 472 838 512 Q 770 544 682 524 Q 612 500 622 446 Z"
            fill="none"
            stroke="#CFE8F8"
            strokeWidth="1.5"
            opacity="0.7"
          />
          {/* Frozen ice highlight streaks */}
          <line x1="652" y1="432" x2="704" y2="418" stroke="#E8F5FD" strokeWidth="2.5" strokeLinecap="round" opacity="0.65" />
          <line x1="785" y1="498" x2="842" y2="474" stroke="#E8F5FD" strokeWidth="2" strokeLinecap="round" opacity="0.55" />
          {/* Shrine islet inside Lake Hylia */}
          <ellipse cx="752" cy="450" rx="46" ry="26" fill="#EDF4FA" stroke="#5381A6" strokeWidth="1.5" />
        </g>

        {/* Northern Highlands & Citadel Mountains (NW/Top) */}
        <g opacity={isDimmed(4) ? 0.35 : 1} aria-hidden="true">
          <MountainPeak x={245} y={182} w={118} h={82} base="#7484A8" shade="#4C587A" />
          <MountainPeak x={330} y={168} w={96} h={64} base="#68789C" shade="#465273" />
          <MountainPeak x={568} y={164} w={106} h={72} base="#7484A8" shade="#4C587A" />
          <MountainPeak x={614} y={176} w={74} h={52} base="#68789C" shade="#465273" />
          <MountainPeak x={165} y={248} w={86} h={56} base="#7C92AB" shade="#536880" />
        </g>

        {/* Death Mountain Volcano Ridge (NE) */}
        <g opacity={isDimmed(2) ? 0.35 : 1} aria-hidden="true">
          <MountainPeak x={706} y={182} w={112} h={74} base="#7A5B56" shade="#523B37" snow="#EDE5E2" />
          <MountainPeak x={862} y={196} w={116} h={78} base="#75534D" shade="#4C332F" snow="#EDE5E2" />
          {/* Central volcano cone */}
          <polygon points="778,86 686,214 872,214" fill="#643E37" />
          <polygon points="778,86 792,214 872,214" fill="#462924" opacity="0.72" />
          <polygon points="778,86 738,142 758,136 774,152 794,136 818,144" fill="#F0E8E6" opacity="0.88" />
          {/* Caldera glow */}
          <ellipse cx="778" cy="100" rx="22" ry="9" fill="url(#volcanoEmber)" />
          {/* Gentle rising steam wisps */}
          <path d="M 768 88 Q 760 66 774 52" fill="none" stroke="#9BB2C7" strokeWidth="3" strokeLinecap="round" opacity="0.45" />
          <path d="M 786 84 Q 798 62 786 46" fill="none" stroke="#9BB2C7" strokeWidth="2.5" strokeLinecap="round" opacity="0.38" />
        </g>

        {/* Kokiri Woods Frosted Pines (SW) */}
        <g opacity={isDimmed(1) ? 0.35 : 1} aria-hidden="true">
          {PINE_CLUSTERS.map((tree, idx) => (
            <SnowPine key={idx} x={tree.x} y={tree.y} s={tree.s} />
          ))}
        </g>

        {/* Subtle Hyrule Field emblem in center */}
        <g transform="translate(495, 326)" opacity="0.22" aria-hidden="true">
          <polygon points="0,-18 -20,16 20,16" fill="none" stroke="#536E86" strokeWidth="1.5" />
          <polygon points="0,16 -10,-1 10,-1" fill="none" stroke="#536E86" strokeWidth="1.2" />
        </g>

        {/* Inter-temple connecting footpaths */}
        <g fill="none" strokeLinecap="round" aria-hidden="true">
          {INTER_TEMPLE_PATHS.map((p) => {
            const unlocked = clearedTemples.has(p.from);
            return (
              <path
                key={`${p.from}-${p.to}`}
                d={p.d}
                stroke={unlocked ? '#C8931E' : '#64809A'}
                strokeWidth={unlocked ? 3.2 : 2.2}
                strokeDasharray={unlocked ? undefined : '7 7'}
                opacity={unlocked ? 0.85 : 0.58}
              />
            );
          })}
        </g>

        {/* Intra-temple trial paths */}
        <g fill="none" strokeLinecap="round" aria-hidden="true">
          {INTRA_TEMPLE_PATHS.map((p) => {
            const cleared = clearedTemples.has(p.temple);
            return (
              <path
                key={p.temple}
                d={p.d}
                stroke={cleared ? '#C8931E' : getTemple(p.temple).color}
                strokeWidth="2.6"
                strokeDasharray={cleared ? undefined : '5 5'}
                opacity={isDimmed(p.temple) ? 0.2 : cleared ? 0.88 : 0.65}
              />
            );
          })}
        </g>

        {/* Region Geography Labels (subtle cartographic ink) */}
        <g className="font-display" textAnchor="middle" fill="#466078" opacity="0.72" fontSize="11.5" letterSpacing="2.4" aria-hidden="true">
          <text x="195" y="330">KOKIRI WOODS</text>
          <text x="778" y="64">DEATH MOUNTAIN</text>
          <text x="752" y="576">LAKE HYLIA</text>
          <text x="458" y="62">SACRED CITADEL</text>
          <text x="488" y="365" fontSize="10" opacity="0.8">HYRULE FIELD</text>
        </g>

        {/* Interactive Temple Sanctuary Landmarks */}
        {[1, 2, 3, 4].map((chapNum) => {
          const temple = getTemple(chapNum);
          const pt = TEMPLE_COORDS[chapNum];
          const isCleared = clearedTemples.has(chapNum);
          const isSelected = selectedTemple === chapNum;
          const isHovered = hoveredTemple === chapNum;
          const dim = isDimmed(chapNum);

          const chapLevels = levels.filter((l) => l.chapterNumber === chapNum);
          const chapSolved = chapLevels.filter((l) => progress.levels[l.id]?.solved).length;

          return (
            <g
              key={chapNum}
              transform={`translate(${pt.x}, ${pt.y})`}
              role="button"
              tabIndex={0}
              aria-label={`${temple.name}, ${chapSolved} of ${chapLevels.length} trials cleared`}
              onClick={() => onSelectTemple(chapNum)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onSelectTemple(chapNum);
                }
              }}
              onMouseEnter={() => setHoveredTemple(chapNum)}
              onMouseLeave={() => setHoveredTemple(null)}
              className="cursor-pointer focus:outline-none"
              style={{
                opacity: dim ? 0.35 : 1,
                transition: 'opacity 180ms ease, transform 180ms ease',
              }}
            >
              {/* Selection / Hover Halo */}
              {(isSelected || isHovered || isCleared) && (
                <circle
                  r={isSelected ? 34 : 30}
                  fill={isCleared ? '#F0C75E' : temple.color}
                  opacity={isSelected ? 0.22 : 0.14}
                />
              )}
              {isSelected && (
                <circle
                  r="30"
                  fill="none"
                  stroke={isCleared ? '#C8931E' : temple.color}
                  strokeWidth="2"
                  strokeDasharray="4 4"
                />
              )}

              {/* Sanctuary Emblem Disc */}
              <circle
                r="24"
                fill="#F8FBFE"
                stroke={isCleared ? '#C8931E' : temple.color}
                strokeWidth={isSelected ? 3 : 2.2}
                style={{
                  transform: isHovered ? 'scale(1.08)' : 'scale(1)',
                  transition: 'transform 160ms ease',
                }}
              />
              <g
                style={{
                  transform: isHovered ? 'scale(1.08)' : 'scale(1)',
                  transition: 'transform 160ms ease',
                }}
              >
                <TempleLandmarkGlyph chapterNumber={chapNum} color={temple.color} cleared={isCleared} />
              </g>

              {/* Clean unboxed-feel name plaque */}
              <g transform="translate(0, 38)">
                <rect
                  x="-66"
                  y="-12"
                  width="132"
                  height="22"
                  rx="6"
                  fill="#F8FBFE"
                  fillOpacity="0.94"
                  stroke={isSelected ? '#1B5E6B' : '#B5CADC'}
                  strokeWidth="1"
                />
                <text
                  textAnchor="middle"
                  y="3"
                  fontSize="11"
                  fontWeight="700"
                  fill="#152431"
                  className="font-display"
                >
                  {temple.name}
                </text>
              </g>
            </g>
          );
        })}

        {/* Interactive 12 Trial Shrine Waypoints */}
        {levels.map((lvl) => {
          const pt = LEVEL_COORDS[lvl.number];
          if (!pt) return null;
          const lp = progress.levels[lvl.id];
          const isSolved = Boolean(lp?.solved);
          const isCurrent = lvl.id === currentLevelId;
          const isSelected = lvl.id === selectedLevelId;
          const isHovered = hoveredLevel?.id === lvl.id;
          const temple = getTemple(lvl.chapterNumber);
          const dim = isDimmed(lvl.chapterNumber);

          const fill = isSolved
            ? '#D99B16'
            : isCurrent
            ? '#1B5E6B'
            : '#F8FBFE';
          const stroke = isSelected
            ? '#152431'
            : isSolved
            ? '#9A6B0A'
            : isCurrent
            ? '#123E47'
            : temple.color;
          const textColor = isSolved || isCurrent ? '#FFFFFF' : '#152431';

          return (
            <g
              key={lvl.id}
              transform={`translate(${pt.x}, ${pt.y})`}
              role="button"
              tabIndex={0}
              aria-label={`Trial ${lvl.number}: ${lvl.title}${isSolved ? ', cleared' : isCurrent ? ', current trial' : ''}`}
              onClick={() => {
                onSelectTemple(lvl.chapterNumber);
                onSelectLevel(lvl.id);
              }}
              onDoubleClick={() => onEnterLevel(lvl.id)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onSelectTemple(lvl.chapterNumber);
                  onSelectLevel(lvl.id);
                }
              }}
              onMouseEnter={() => setHoveredLevel(lvl)}
              onMouseLeave={() => setHoveredLevel((prev) => (prev?.id === lvl.id ? null : prev))}
              className="cursor-pointer focus:outline-none"
              style={{ opacity: dim ? 0.3 : 1, transition: 'opacity 180ms ease' }}
            >
              {/* Selection or active beacon ring */}
              {(isSelected || isCurrent) && (
                <circle
                  r={isSelected ? 23 : 21}
                  fill="none"
                  stroke={isSelected ? '#152431' : '#1B5E6B'}
                  strokeWidth={isSelected ? 2.2 : 1.5}
                  strokeDasharray={isSelected ? undefined : '3 3'}
                  opacity={isSelected ? 0.9 : 0.72}
                />
              )}

              {/* Shrine node */}
              <g
                style={{
                  transform: isHovered ? 'scale(1.14)' : 'scale(1)',
                  transition: 'transform 150ms cubic-bezier(0.16, 1, 0.3, 1)',
                }}
              >
                <circle r="16" fill={fill} stroke={stroke} strokeWidth="2.2" />
                <text
                  textAnchor="middle"
                  y="4.5"
                  fontSize="11.5"
                  fontWeight="700"
                  fill={textColor}
                  className="font-mono"
                >
                  {String(lvl.number).padStart(2, '0')}
                </text>
                {isSolved && (
                  <g transform="translate(11, -11)" aria-hidden="true">
                    <circle r="6" fill="#152431" />
                    <path d="M -2.5 0.2 L -0.7 2 L 2.8 -1.8" fill="none" stroke="#F8D264" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
                  </g>
                )}
              </g>
            </g>
          );
        })}

        {/* Hover Tooltip for Shrines */}
        {hoveredLevel && LEVEL_COORDS[hoveredLevel.number] && (() => {
          const pt = LEVEL_COORDS[hoveredLevel.number];
          const tx = pt.x > 740 ? pt.x - 188 : pt.x + 22;
          const ty = pt.y < 140 ? pt.y + 18 : pt.y - 44;
          const solved = progress.levels[hoveredLevel.id]?.solved;
          return (
            <g transform={`translate(${tx}, ${ty})`} pointerEvents="none" aria-hidden="true">
              <rect width="166" height="44" rx="8" fill="#12212E" fillOpacity="0.94" stroke="#7AA5C7" strokeWidth="1.2" />
              <text x="11" y="18" fontSize="11" fontWeight="700" fill="#F8FBFE" className="font-display">
                {hoveredLevel.title.length > 22 ? hoveredLevel.title.slice(0, 21) + '…' : hoveredLevel.title}
              </text>
              <text x="11" y="34" fontSize="10" fill="#BFD7EB" className="font-sans">
                {solved ? 'Cleared' : 'Click to inspect'} · Par {hoveredLevel.par} · {hoveredLevel.xp} XP
              </text>
            </g>
          );
        })()}

        {/* Decorative Compass Rose (Bottom Left) */}
        <g transform="translate(74, 540)" aria-hidden="true">
          <circle r="30" fill="#F8FBFE" fillOpacity="0.7" stroke="#8FAEC8" strokeWidth="1.2" />
          <polygon points="0,-24 -4,-4 4,-4" fill="#1B5E6B" />
          <polygon points="0,24 -4,4 4,4" fill="#7C98B2" />
          <polygon points="-24,0 -4,-4 -4,4" fill="#7C98B2" />
          <polygon points="24,0 4,-4 4,4" fill="#7C98B2" />
          <circle r="3" fill="#C8931E" />
          <text y="-34" textAnchor="middle" fontSize="9.5" fontWeight="700" fill="#32495C" className="font-display">N</text>
        </g>

        {/* Subtle Cartographic Inner Frame */}
        <rect x="14" y="14" width="972" height="592" rx="14" fill="none" stroke="#8BA9C3" strokeWidth="1.5" opacity="0.65" pointerEvents="none" />
        <rect x="20" y="20" width="960" height="580" rx="10" fill="none" stroke="#8BA9C3" strokeWidth="0.9" opacity="0.45" pointerEvents="none" />
      </svg>

      {/* Quiet Map Legend Footer */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#C2D4E4] bg-[#F8FBFE]/95 px-4 py-2.5 text-xs text-[#4A6073]">
        <div className="flex flex-wrap items-center gap-4">
          <span className="inline-flex items-center gap-1.5">
            <span className="inline-block h-3 w-3 rounded-full border-2 border-[#1B5E6B] bg-[#F8FBFE]" aria-hidden="true" />
            Unsealed
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="inline-block h-3 w-3 rounded-full border border-[#123E47] bg-[#1B5E6B]" aria-hidden="true" />
            Current trial
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="inline-block h-3 w-3 rounded-full border border-[#9A6B0A] bg-[#D99B16]" aria-hidden="true" />
            Cleared
          </span>
        </div>
        <span className="text-[#60778B]">
          Click any temple or shrine to inspect · Double-click to play
        </span>
      </div>
    </div>
  );
}
