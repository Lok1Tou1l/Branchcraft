/**
 * Handcrafted 16-bit SNES-style pixel art sprites, dungeon tile themes,
 * and tile rendering utilities for the Branchcraft commit-graph canvas.
 */

export interface DungeonPalette {
  id: number;
  floorA: string;
  floorB: string;
  floorAccent: string;
  wallTop: string;
  wallFace: string;
  wallBorder: string;
  pathBase: string;
  pathLight: string;
  pathDark: string;
  propA: string;
  propB: string;
  waterOrLavaA: string;
  waterOrLavaB: string;
  shrineStone: string;
  shrineHighlight: string;
  shrineShadow: string;
  ambientGlow: string;
  bannerColor: string;
}

export const DUNGEON_PALETTES: Record<number, DungeonPalette> = {
  // 1: Forest Temple (Kokiri / Lost Woods vibe)
  1: {
    id: 1,
    floorA: '#3C7A3D',
    floorB: '#356E37',
    floorAccent: '#4D9449',
    wallTop: '#264226',
    wallFace: '#524938',
    wallBorder: '#1A2D1A',
    pathBase: '#C8B07B',
    pathLight: '#E0CC99',
    pathDark: '#967F50',
    propA: '#235927',
    propB: '#66B84F',
    waterOrLavaA: '#287BA8',
    waterOrLavaB: '#48A9D4',
    shrineStone: '#CFC7B0',
    shrineHighlight: '#EFE8D5',
    shrineShadow: '#877E68',
    ambientGlow: 'rgba(255, 232, 130, 0.14)',
    bannerColor: '#2B8F56',
  },
  // 2: Fire Temple (Death Mountain cavern vibe)
  2: {
    id: 2,
    floorA: '#422C2A',
    floorB: '#3A2524',
    floorAccent: '#543834',
    wallTop: '#231514',
    wallFace: '#5E382A',
    wallBorder: '#140B0A',
    pathBase: '#7D6A62',
    pathLight: '#A18B80',
    pathDark: '#52433D',
    propA: '#9E3219',
    propB: '#F29A2E',
    waterOrLavaA: '#CF3A17',
    waterOrLavaB: '#FF9E2C',
    shrineStone: '#9C8A7F',
    shrineHighlight: '#C7B5A9',
    shrineShadow: '#54453E',
    ambientGlow: 'rgba(255, 138, 42, 0.18)',
    bannerColor: '#C84220',
  },
  // 3: Water Temple (Zora Sanctuary vibe)
  3: {
    id: 3,
    floorA: '#1E5B85',
    floorB: '#1A5278',
    floorAccent: '#2A76A8',
    wallTop: '#16354D',
    wallFace: '#7D9AB0',
    wallBorder: '#0E2436',
    pathBase: '#B7CBD9',
    pathLight: '#DDEBF5',
    pathDark: '#7C96A8',
    propA: '#134263',
    propB: '#66C8F2',
    waterOrLavaA: '#1B6FA6',
    waterOrLavaB: '#70D2FA',
    shrineStone: '#CBDCE8',
    shrineHighlight: '#F0F7FC',
    shrineShadow: '#6D8596',
    ambientGlow: 'rgba(130, 224, 255, 0.16)',
    bannerColor: '#2479B5',
  },
  // 4: Temple of Time (Sacred Sanctuary vibe)
  4: {
    id: 4,
    floorA: '#3A3A5C',
    floorB: '#323250',
    floorAccent: '#4B4B75',
    wallTop: '#212138',
    wallFace: '#68688C',
    wallBorder: '#131324',
    pathBase: '#CFC9DA',
    pathLight: '#EDE8F5',
    pathDark: '#968FA8',
    propA: '#B88A1E',
    propB: '#F7D75C',
    waterOrLavaA: '#3B2F6E',
    waterOrLavaB: '#C79B2A',
    shrineStone: '#DFDAEB',
    shrineHighlight: '#FAF7FF',
    shrineShadow: '#877EA1',
    ambientGlow: 'rgba(255, 226, 125, 0.2)',
    bannerColor: '#674FB0',
  },
};

export function getDungeonPalette(templeNumber: number): DungeonPalette {
  return DUNGEON_PALETTES[templeNumber] || DUNGEON_PALETTES[1];
}

// ─── PIXEL ART SPRITE MATRICES (16x16) ───────────────────────────────────

const SPRITE_COLORS: Record<string, string> = {
  '.': '', // transparent
  k: '#171C16', // crisp dark outline
  g: '#209E43', // Link tunic emerald
  G: '#146E2E', // Link tunic shadow
  h: '#42C75C', // Link tunic highlight
  y: '#F2C14E', // Blond hair
  Y: '#C79022', // Hair shadow
  s: '#F5CCA2', // Skin tone
  S: '#D19A6E', // Skin shadow
  b: '#7A4B23', // Leather belt / boots
  B: '#4E2E14', // Dark boot / sheath
  w: '#F4F1E6', // Shield / blade glint
  c: '#2E6BD1', // Shield royal blue
  r: '#D94330', // Shield ruby trim
  d: '#E8B730', // Gold buckle / Triforce
  f: '#FFF3A8', // Bright fairy / flame core
  e: '#78E4FF', // Fairy cyan wing / rune
  o: '#FF8424', // Torch orange
};

/** Classic top-down 16x16 young forest hero standing idle (facing right/front). */
export const LINK_IDLE_A: string[] = [
  '......kkkk......',
  '.....khhhgk.....',
  '....kggggggk....',
  '...kGggddggGk...',
  '...kkyyyyyykk...',
  '..kkyssssssykk..',
  '..kysksSskssyk..',
  '..kYssSSSSssYk..',
  '...kggddggcck...',
  '..khhgggggcwck..',
  '..ksggbbbccrck..',
  '...kgBdddBcGk...',
  '...kGggggggkB...',
  '....kbb..bbk....',
  '....kBB..BBk....',
  '................',
];

export const LINK_IDLE_B: string[] = [
  '................',
  '......kkkk......',
  '.....khhhgk.....',
  '....kggggggk....',
  '...kGggddggGk...',
  '...kkyyyyyykk...',
  '..kkyssssssykk..',
  '..kysksSskssyk..',
  '..kYssSSSSssYk..',
  '...kggddggcck...',
  '..khhgggggcwck..',
  '..ksggbbbccrck..',
  '...kgBdddBcGk...',
  '....kbb..bbk....',
  '....kBB..BBk....',
  '................',
];

export const LINK_WALK_A: string[] = [
  '......kkkk......',
  '.....khhhgk.....',
  '....kggggggk....',
  '...kGggddggGk...',
  '...kkyyyyyykk...',
  '..kkyssssssykk..',
  '..kysksSskssyk..',
  '..kYssSSSSssYk..',
  '...kggddggcck...',
  '..khhgggggcwck..',
  '..ksggbbbccrck..',
  '...kgBdddBcGk...',
  '...kbbggggkB....',
  '...kBB...kbbk...',
  '..........kBBk..',
  '................',
];

export const LINK_WALK_B: string[] = [
  '......kkkk......',
  '.....khhhgk.....',
  '....kggggggk....',
  '...kGggddggGk...',
  '...kkyyyyyykk...',
  '..kkyssssssykk..',
  '..kysksSskssyk..',
  '..kYssSSSSssYk..',
  '...kggddggcck...',
  '..khhgggggcwck..',
  '..ksggbbbccrck..',
  '...kgBdddBcGk...',
  '...kgggkbbkB....',
  '..kbbk..kBBk....',
  '..kBBk..........',
  '................',
];

export const FAIRY_FRAME: string[] = [
  '.e..e.',
  '.effe.',
  '..ff..',
  '.e..e.',
];

export const TRIFORCE_MINI_SPRITE: string[] = [
  '....kk....',
  '...kddk...',
  '..kdfddk..',
  '..kddddk..',
  '.kddkkddk.',
  'kdfk..kddk',
  'kddk..kddk',
  'kkkkkkkkkk',
];

export const TORCH_FRAME_A: string[] = [
  '...f....',
  '..fof...',
  '.foooo..',
  '..ooor..',
  '..kbbk..',
  '..kBBk..',
  '..kBBk..',
  '.kBBBBk.',
];

export const TORCH_FRAME_B: string[] = [
  '....f...',
  '..ffof..',
  '..oooo..',
  '.fooor..',
  '..kbbk..',
  '..kBBk..',
  '..kBBk..',
  '.kBBBBk.',
];

export const BUSH_SPRITE: string[] = [
  '..kkkkkk..',
  '.kGGGGGGk.',
  'kGggggggGk',
  'kGghhgghGk',
  'kggggggggk',
  'kGGGggGGGk',
  '.kGGGGGGk.',
  '..kkkkkk..',
];

export function drawPixelSprite(
  ctx: CanvasRenderingContext2D,
  matrix: string[],
  x: number,
  y: number,
  pixelSize: number,
  flipX = false
) {
  const h = matrix.length;
  const w = matrix[0]?.length ?? 0;
  for (let row = 0; row < h; row++) {
    const line = matrix[row];
    for (let col = 0; col < w; col++) {
      const ch = line[col];
      const color = SPRITE_COLORS[ch];
      if (!color) continue;
      ctx.fillStyle = color;
      const drawCol = flipX ? w - 1 - col : col;
      ctx.fillRect(
        Math.round(x + drawCol * pixelSize),
        Math.round(y + row * pixelSize),
        pixelSize,
        pixelSize
      );
    }
  }
}

/** Deterministic pseudo-random helper for dungeon tile decorations. */
export function tileHash(tx: number, ty: number, seed: number): number {
  let n = tx * 374761393 + ty * 668265263 + seed * 1442695041;
  n = (n ^ (n >>> 13)) * 1274126177;
  return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
}
