import { useEffect, useMemo, useRef, useState } from 'react';
import { computeGraphLayout, getBranchColor } from '../git/layout';
import {
  BUSH_SPRITE,
  drawPixelSprite,
  FAIRY_FRAME,
  getDungeonPalette,
  LINK_IDLE_A,
  LINK_IDLE_B,
  LINK_WALK_A,
  LINK_WALK_B,
  tileHash,
  TORCH_FRAME_A,
  TORCH_FRAME_B,
  TRIFORCE_MINI_SPRITE,
} from '../git/pixelSprites';
import type { PositionedNode, RepoState } from '../types/git';

interface CommitGraphProps {
  state: RepoState;
  templeNumber?: number;
  ghostState?: RepoState | null;
  showGhost?: boolean;
  mini?: boolean;
  interactive?: boolean;
  newCommitIds?: Set<string>;
  selectedCommitId?: string | null;
  onSelectCommit?: (commitId: string | null) => void;
  onQuickCommand?: (cmd: string) => void;
  className?: string;
}

interface BranchHitBox {
  branchName: string;
  x: number;
  y: number;
  w: number;
  h: number;
}

/** Draw a crisp stepped pixel-art stone dungeon pathway between parent (left) and child (right). */
function drawPixelPath(
  ctx: CanvasRenderingContext2D,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  branchColor: string,
  palette: ReturnType<typeof getDungeonPalette>,
  reachable: boolean,
  isMergeEdge: boolean,
  mini: boolean
) {
  const halfW = mini ? 4 : 8;
  const step = mini ? 6 : 8;

  // Compute polyline points for a crisp stepped dungeon trail
  const points: Array<{ x: number; y: number }> = [];
  if (Math.abs(y1 - y2) < 2) {
    points.push({ x: x1, y: y1 }, { x: x2, y: y2 });
  } else {
    const midX = Math.round((x1 + x2) / 2);
    points.push({ x: x1, y: y1 }, { x: midX, y: y1 }, { x: midX, y: y2 }, { x: x2, y: y2 });
  }

  ctx.save();
  if (!reachable) ctx.globalAlpha = 0.42;

  // Draw thick dark pixel outline first
  for (let i = 0; i < points.length - 1; i++) {
    const a = points[i];
    const b = points[i + 1];
    const minX = Math.min(a.x, b.x) - halfW - 2;
    const minY = Math.min(a.y, b.y) - halfW - 2;
    const w = Math.abs(b.x - a.x) + (halfW + 2) * 2;
    const h = Math.abs(b.y - a.y) + (halfW + 2) * 2;
    ctx.fillStyle = palette.wallBorder;
    ctx.fillRect(Math.round(minX), Math.round(minY), Math.round(w), Math.round(h));
  }

  // Colored branch trim border
  for (let i = 0; i < points.length - 1; i++) {
    const a = points[i];
    const b = points[i + 1];
    const minX = Math.min(a.x, b.x) - halfW;
    const minY = Math.min(a.y, b.y) - halfW;
    const w = Math.abs(b.x - a.x) + halfW * 2;
    const h = Math.abs(b.y - a.y) + halfW * 2;
    ctx.fillStyle = reachable ? branchColor : '#6B7280';
    ctx.fillRect(Math.round(minX), Math.round(minY), Math.round(w), Math.round(h));
  }

  // Inner cobblestone / marble road surface
  const innerW = Math.max(2, halfW - (mini ? 1.5 : 3));
  for (let i = 0; i < points.length - 1; i++) {
    const a = points[i];
    const b = points[i + 1];
    const minX = Math.min(a.x, b.x) - innerW;
    const minY = Math.min(a.y, b.y) - innerW;
    const w = Math.abs(b.x - a.x) + innerW * 2;
    const h = Math.abs(b.y - a.y) + innerW * 2;
    ctx.fillStyle = reachable ? (isMergeEdge ? palette.pathLight : palette.pathBase) : '#8D8F8C';
    ctx.fillRect(Math.round(minX), Math.round(minY), Math.round(w), Math.round(h));

    // Pixel stepping stone mortar ticks
    if (!mini) {
      const horiz = Math.abs(b.x - a.x) >= Math.abs(b.y - a.y);
      ctx.fillStyle = reachable ? palette.pathDark : '#666966';
      if (horiz) {
        const startX = Math.min(a.x, b.x);
        const endX = Math.max(a.x, b.x);
        for (let sx = startX + step; sx < endX; sx += step * 2) {
          ctx.fillRect(Math.round(sx), Math.round(a.y - innerW), 2, Math.round(innerW * 2));
        }
        // Dashed gold rune dots along merge edges
        if (isMergeEdge && reachable) {
          ctx.fillStyle = '#F7D75C';
          for (let sx = startX + 8; sx < endX; sx += 14) {
            ctx.fillRect(Math.round(sx), Math.round(a.y - 1), 4, 2);
          }
        }
      } else {
        const startY = Math.min(a.y, b.y);
        const endY = Math.max(a.y, b.y);
        for (let sy = startY + step; sy < endY; sy += step * 2) {
          ctx.fillRect(Math.round(a.x - innerW), Math.round(sy), Math.round(innerW * 2), 2);
        }
      }
    }
  }

  ctx.restore();
}

/** Draws a crisp retro pixel sign rectangle with drop shadow. */
function drawPixelSign(
  ctx: CanvasRenderingContext2D,
  text: string,
  cx: number,
  topY: number,
  bgColor: string,
  borderColor: string,
  textColor: string,
  mini: boolean
): { x: number; y: number; w: number; h: number } {
  const fontSize = mini ? 8.5 : 10.5;
  ctx.font = `700 ${fontSize}px "JetBrains Mono", monospace`;
  const textW = ctx.measureText(text).width;
  const padX = mini ? 5 : 8;
  const w = Math.round(textW + padX * 2);
  const h = mini ? 15 : 20;
  const x = Math.round(cx - w / 2);
  const y = Math.round(topY);

  // Drop shadow
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  ctx.fillRect(x + 2, y + 2, w, h);

  // Border
  ctx.fillStyle = borderColor;
  ctx.fillRect(x, y, w, h);

  // Inner fill
  ctx.fillStyle = bgColor;
  ctx.fillRect(x + 2, y + 2, w - 4, h - 4);

  // Subtle top pixel highlight
  ctx.fillStyle = 'rgba(255,255,255,0.22)';
  ctx.fillRect(x + 2, y + 2, w - 4, 2);

  // Crisp text
  ctx.fillStyle = textColor;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, Math.round(cx), Math.round(y + h / 2 + 0.5));

  return { x, y, w, h };
}

export function CommitGraph({
  state,
  templeNumber = 1,
  ghostState,
  showGhost = false,
  mini = false,
  interactive = true,
  selectedCommitId,
  onSelectCommit,
  onQuickCommand,
  className = '',
}: CommitGraphProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const hoveredIdRef = useRef<string | null>(null);
  hoveredIdRef.current = hoveredId;

  const selectedIdRef = useRef<string | null>(selectedCommitId ?? null);
  selectedIdRef.current = selectedCommitId ?? null;

  const branchHitBoxesRef = useRef<BranchHitBox[]>([]);

  const layout = useMemo(
    () =>
      computeGraphLayout(state, {
        spacingX: mini ? 68 : 118,
        spacingY: mini ? 54 : 88,
        paddingX: mini ? 52 : 96,
        paddingY: mini ? 50 : 94,
      }),
    [state, mini]
  );

  const ghostLayout = useMemo(() => {
    if (!ghostState || !showGhost) return null;
    return computeGraphLayout(ghostState, {
      spacingX: mini ? 68 : 118,
      spacingY: mini ? 54 : 88,
      paddingX: mini ? 52 : 96,
      paddingY: mini ? 50 : 94,
    });
  }, [ghostState, showGhost, mini]);

  const palette = getDungeonPalette(templeNumber);
  const extraTop = mini ? 14 : 28;
  const extraBottom = mini ? 18 : 30;
  const worldW = Math.max(layout.width, ghostLayout?.width ?? 0, mini ? 240 : 620);
  const worldH = Math.max(layout.height + extraTop + extraBottom, mini ? 146 : 332);

  // Track Link's smooth pixel position when HEAD moves between commits
  const headNode = useMemo(() => layout.nodes.find((n) => n.isHead) ?? layout.nodes[0], [layout]);
  const linkPosRef = useRef<{ x: number; y: number; facingLeft: boolean; moving: boolean }>({
    x: headNode ? headNode.x : 100,
    y: headNode ? headNode.y + extraTop : 100,
    facingLeft: false,
    moving: false,
  });

  // Always keep refs fresh for the requestAnimationFrame loop
  const renderDataRef = useRef({
    state,
    layout,
    ghostLayout,
    showGhost,
    palette,
    templeNumber,
    worldW,
    worldH,
    extraTop,
    mini,
    headNode,
  });
  renderDataRef.current = {
    state,
    layout,
    ghostLayout,
    showGhost,
    palette,
    templeNumber,
    worldW,
    worldH,
    extraTop,
    mini,
    headNode,
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    let rafId = 0;
    let lastTime = performance.now();

    function drawFrame(now: number) {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;
      const d = renderDataRef.current;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);

      // Keep backing buffer crisp at native DPR
      const targetW = Math.round(d.worldW * dpr);
      const targetH = Math.round(d.worldH * dpr);
      if (canvas!.width !== targetW || canvas!.height !== targetH) {
        canvas!.width = targetW;
        canvas!.height = targetH;
      }

      ctx!.save();
      ctx!.scale(dpr, dpr);
      ctx!.imageSmoothingEnabled = false;

      const t = now * 0.001;
      const tile = d.mini ? 16 : 24;
      const cols = Math.ceil(d.worldW / tile) + 1;
      const rows = Math.ceil(d.worldH / tile) + 1;
      const wallRows = 1;

      // ─── 1. DUNGEON TILEMAP BACKGROUND ────────────────────────────
      for (let ty = 0; ty < rows; ty++) {
        for (let tx = 0; tx < cols; tx++) {
          const px = tx * tile;
          const py = ty * tile;
          const h = tileHash(tx, ty, d.templeNumber);

          // Top carved dungeon wall
          if (ty < wallRows) {
            ctx!.fillStyle = d.palette.wallTop;
            ctx!.fillRect(px, py, tile, tile);
            ctx!.fillStyle = d.palette.wallFace;
            ctx!.fillRect(px, py + Math.floor(tile * 0.45), tile, Math.ceil(tile * 0.5));
            ctx!.fillStyle = d.palette.wallBorder;
            ctx!.fillRect(px, py + tile - 2, tile, 2);
            ctx!.fillRect(px + tile - 1, py + Math.floor(tile * 0.45), 1, Math.ceil(tile * 0.55));
            continue;
          }

          // Bottom dungeon border (lava river / water moat / stone rim)
          if (ty === rows - 1 || ty === rows - 2 && d.worldH > 200 && py + tile >= d.worldH - 2) {
            const wave = Math.floor(t * 2 + tx) % 2 === 0;
            if (d.templeNumber === 2) {
              // Bubbling lava trench
              ctx!.fillStyle = wave ? d.palette.waterOrLavaA : '#B82E12';
              ctx!.fillRect(px, py, tile, tile);
              if (h > 0.55) {
                ctx!.fillStyle = d.palette.waterOrLavaB;
                ctx!.fillRect(px + 4, py + (wave ? 4 : 7), 8, 3);
              }
            } else if (d.templeNumber === 3) {
              // Shimmering Zora water border
              ctx!.fillStyle = d.palette.waterOrLavaA;
              ctx!.fillRect(px, py, tile, tile);
              ctx!.fillStyle = d.palette.waterOrLavaB;
              ctx!.fillRect(px + (wave ? 2 : 7), py + 6, 8, 2);
            } else {
              ctx!.fillStyle = d.palette.wallFace;
              ctx!.fillRect(px, py, tile, tile);
              ctx!.fillStyle = d.palette.wallBorder;
              ctx!.fillRect(px, py, tile, 2);
            }
            continue;
          }

          // Checkered floor tile base
          const checker = (tx + ty) % 2 === 0;
          ctx!.fillStyle = checker ? d.palette.floorA : d.palette.floorB;
          ctx!.fillRect(px, py, tile, tile);

          // Subtle pixel brick/moss texture details
          if (!d.mini) {
            if (d.templeNumber === 1) {
              // Grass tufts & tiny wildflowers
              if (h > 0.84) {
                ctx!.fillStyle = d.palette.floorAccent;
                ctx!.fillRect(px + 5, py + 7, 2, 4);
                ctx!.fillRect(px + 8, py + 6, 2, 5);
                ctx!.fillRect(px + 11, py + 8, 2, 3);
              } else if (h < 0.08) {
                ctx!.fillStyle = '#F7F1B0';
                ctx!.fillRect(px + 9, py + 10, 3, 3);
                ctx!.fillStyle = '#FFFFFF';
                ctx!.fillRect(px + 10, py + 10, 1, 1);
              }
              // Bushes along far top/bottom border
              if ((ty === wallRows && h > 0.72) || (ty === rows - 3 && h < 0.22)) {
                drawPixelSprite(ctx!, BUSH_SPRITE, px + 2, py + 2, 2);
              }
            } else if (d.templeNumber === 2) {
              // Volcanic floor bricks & ember cracks
              ctx!.fillStyle = d.palette.wallBorder;
              ctx!.fillRect(px, py + tile - 1, tile, 1);
              ctx!.fillRect(px + (ty % 2 === 0 ? 11 : 4), py, 1, tile);
              if (h > 0.9) {
                const pulse = 0.55 + 0.4 * Math.sin(t * 3 + tx);
                ctx!.fillStyle = `rgba(255, 130, 36, ${pulse.toFixed(2)})`;
                ctx!.fillRect(px + 6, py + 8, 7, 2);
                ctx!.fillRect(px + 10, py + 10, 4, 2);
              }
              // Wall torches along top border
              if (ty === wallRows && tx % 4 === 2) {
                const frame = Math.floor(t * 5 + tx) % 2 === 0 ? TORCH_FRAME_A : TORCH_FRAME_B;
                ctx!.fillStyle = 'rgba(255, 168, 52, 0.22)';
                ctx!.beginPath();
                ctx!.arc(px + 12, py + 8, 26 + (frame === TORCH_FRAME_A ? 2 : 0), 0, Math.PI * 2);
                ctx!.fill();
                drawPixelSprite(ctx!, frame, px + 4, py - 2, 2);
              }
            } else if (d.templeNumber === 3) {
              // Water Temple shimmering caustics & marble edge tiles
              const ripple = Math.sin(t * 2 + tx * 0.8 + ty * 0.5) > 0.5;
              if (ripple && h > 0.55) {
                ctx!.fillStyle = 'rgba(130, 224, 255, 0.28)';
                ctx!.fillRect(px + 3, py + 6, 10, 2);
                ctx!.fillRect(px + 7, py + 12, 6, 2);
              }
              if (ty === wallRows || ty === rows - 3) {
                ctx!.fillStyle = '#537E9C';
                ctx!.fillRect(px, py, tile, tile);
                ctx!.fillStyle = '#9BC2DB';
                ctx!.fillRect(px + 2, py + 2, tile - 4, 2);
              }
            } else if (d.templeNumber === 4) {
              // Temple of Time checkered marble & gold inlay strip
              ctx!.fillStyle = 'rgba(200, 155, 43, 0.14)';
              if (ty === wallRows || ty === rows - 3) {
                ctx!.fillStyle = '#B88A1E';
                ctx!.fillRect(px, py + (ty === wallRows ? 2 : tile - 5), tile, 3);
              }
              if (h > 0.88) {
                ctx!.fillStyle = 'rgba(247, 215, 92, 0.22)';
                ctx!.fillRect(px + 9, py + 9, 4, 4);
              }
            }
          }
        }
      }

      // Temple of Time slanting stained-glass sunbeams + golden center floor seal
      if (!d.mini && d.templeNumber === 4) {
        ctx!.save();
        ctx!.fillStyle = 'rgba(255, 232, 138, 0.08)';
        for (let i = 0; i < 3; i++) {
          const bx = d.worldW * (0.2 + i * 0.3);
          ctx!.beginPath();
          ctx!.moveTo(bx, 0);
          ctx!.lineTo(bx + 70, 0);
          ctx!.lineTo(bx + 15, d.worldH);
          ctx!.lineTo(bx - 55, d.worldH);
          ctx!.closePath();
          ctx!.fill();
        }
        // Inlaid golden Triforce watermark in stone floor center
        drawPixelSprite(ctx!, TRIFORCE_MINI_SPRITE, d.worldW / 2 - 40, d.worldH / 2 - 32, 8);
        ctx!.restore();
      }

      // Forest Temple soft dappled canopy sunlight shafts
      if (!d.mini && d.templeNumber === 1) {
        ctx!.fillStyle = d.palette.ambientGlow;
        ctx!.beginPath();
        ctx!.arc(d.worldW * 0.22, d.worldH * 0.35, 72, 0, Math.PI * 2);
        ctx!.arc(d.worldW * 0.78, d.worldH * 0.45, 84, 0, Math.PI * 2);
        ctx!.fill();
      }

      // ─── 2. GHOST TARGET OVERLAY ──────────────────────────────────
      if (d.ghostLayout && d.showGhost) {
        ctx!.save();
        ctx!.globalAlpha = 0.72;
        for (const edge of d.ghostLayout.edges) {
          ctx!.strokeStyle = '#FDE047';
          ctx!.lineWidth = 3;
          ctx!.setLineDash([6, 6]);
          ctx!.beginPath();
          ctx!.moveTo(edge.to.x, edge.to.y + d.extraTop);
          ctx!.lineTo(edge.from.x, edge.from.y + d.extraTop);
          ctx!.stroke();
        }
        ctx!.setLineDash([]);
        for (const gn of d.ghostLayout.nodes) {
          const gx = gn.x;
          const gy = gn.y + d.extraTop;
          ctx!.strokeStyle = '#FDE047';
          ctx!.lineWidth = 2;
          ctx!.strokeRect(Math.round(gx - 22), Math.round(gy - 18), 44, 36);
          if (gn.branches.length > 0 || gn.tags.length > 0) {
            drawPixelSprite(ctx!, TRIFORCE_MINI_SPRITE, gx - 10, gy - 38, 2);
          }
        }
        ctx!.restore();
      }

      // ─── 3. PIXEL DUNGEON PATHWAYS (EDGES) ────────────────────────
      for (const edge of d.layout.edges) {
        drawPixelPath(
          ctx!,
          edge.to.x,
          edge.to.y + d.extraTop,
          edge.from.x,
          edge.from.y + d.extraTop,
          edge.color,
          d.palette,
          edge.isReachable,
          edge.isMergeEdge,
          d.mini
        );
      }

      // ─── 4. COMMIT SHRINES / PEDESTALS (NODES) ────────────────────
      const shrineW = d.mini ? 26 : 42;
      const shrineH = d.mini ? 20 : 32;
      const currentHover = hoveredIdRef.current;
      const currentSelected = selectedIdRef.current;

      for (const node of d.layout.nodes) {
        const cx = Math.round(node.x);
        const cy = Math.round(node.y + d.extraTop);
        const isMerge = node.commit.kind === 'merge' || node.commit.parents.length > 1;
        const isCopied = node.commit.kind === 'copied';
        const isRevert = node.commit.kind === 'revert';
        const isHovered = currentHover === node.id;
        const isSelected = currentSelected === node.id;

        ctx!.save();
        if (!node.isReachable) ctx!.globalAlpha = 0.48;

        // Ground shadow under pedestal
        ctx!.fillStyle = 'rgba(0, 0, 0, 0.35)';
        ctx!.fillRect(cx - shrineW / 2 + 2, cy - shrineH / 2 + 5, shrineW, shrineH);

        // Soft glowing aura under HEAD pedestal
        if (node.isHead && !d.mini) {
          const glow = 0.25 + 0.1 * Math.sin(t * 4);
          ctx!.fillStyle = `rgba(250, 204, 21, ${glow.toFixed(2)})`;
          ctx!.fillRect(cx - shrineW / 2 - 6, cy - shrineH / 2 - 6, shrineW + 12, shrineH + 12);
        }

        // Stone base front edge (2.5D SNES depth!)
        ctx!.fillStyle = d.palette.wallBorder;
        ctx!.fillRect(cx - shrineW / 2 - 2, cy - shrineH / 2 - 2, shrineW + 4, shrineH + 6);

        ctx!.fillStyle = d.palette.shrineShadow;
        ctx!.fillRect(cx - shrineW / 2, cy + shrineH / 2 - 4, shrineW, 6);

        // Pedestal top stone surface
        ctx!.fillStyle = isMerge
          ? '#F3D674'
          : isRevert
          ? '#E8B8B0'
          : node.isHead
          ? '#FFF3C4'
          : d.palette.shrineStone;
        ctx!.fillRect(cx - shrineW / 2, cy - shrineH / 2, shrineW, shrineH - 2);

        // Top bevel highlight
        ctx!.fillStyle = isMerge ? '#FFF2B2' : d.palette.shrineHighlight;
        ctx!.fillRect(cx - shrineW / 2, cy - shrineH / 2, shrineW, 3);

        // Branch-colored inner rune border
        ctx!.strokeStyle = isRevert ? '#B83A1E' : isCopied ? '#2563EB' : node.color;
        ctx!.lineWidth = d.mini ? 2 : 3;
        if (isCopied) ctx!.setLineDash([4, 3]);
        ctx!.strokeRect(cx - shrineW / 2 + 3, cy - shrineH / 2 + 4, shrineW - 6, shrineH - 10);
        ctx!.setLineDash([]);

        // Center rupee/crystal label
        ctx!.fillStyle = isRevert ? '#8A1C10' : '#18211C';
        const label = isRevert && !d.mini ? `↺${node.commit.label}` : node.commit.label;
        ctx!.font = `700 ${d.mini ? (label.length > 3 ? 7.5 : 9) : label.length > 3 ? 10 : 12}px "JetBrains Mono", monospace`;
        ctx!.textAlign = 'center';
        ctx!.textBaseline = 'middle';
        ctx!.fillText(label, cx, cy - 1);

        // Commit caption below pedestal (main canvas only, lane <= 0)
        if (!d.mini && node.lane <= 0 && !node.tags.length) {
          const msg =
            node.commit.message.length > 16
              ? `${node.commit.message.slice(0, 15)}…`
              : node.commit.message;
          ctx!.font = '600 9.5px "Plus Jakarta Sans", sans-serif';
          const mw = ctx!.measureText(msg).width + 8;
          ctx!.fillStyle = 'rgba(13, 20, 16, 0.72)';
          ctx!.fillRect(Math.round(cx - mw / 2), cy + shrineH / 2 + 6, Math.round(mw), 14);
          ctx!.fillStyle = '#F5EEDB';
          ctx!.fillText(msg, cx, cy + shrineH / 2 + 13.5);
        }

        // Classic Zelda golden 4-corner targeting reticle on hover / selection
        if (!d.mini && (isHovered || isSelected)) {
          const rx = cx - shrineW / 2 - 5;
          const ry = cy - shrineH / 2 - 5;
          const rw = shrineW + 10;
          const rh = shrineH + 12;
          const corner = 7;
          ctx!.fillStyle = isSelected ? '#FACC15' : '#FEF08A';
          // Top-left
          ctx!.fillRect(rx, ry, corner, 3);
          ctx!.fillRect(rx, ry, 3, corner);
          // Top-right
          ctx!.fillRect(rx + rw - corner, ry, corner, 3);
          ctx!.fillRect(rx + rw - 3, ry, 3, corner);
          // Bottom-left
          ctx!.fillRect(rx, ry + rh - 3, corner, 3);
          ctx!.fillRect(rx, ry + rh - corner, 3, corner);
          // Bottom-right
          ctx!.fillRect(rx + rw - corner, ry + rh - 3, corner, 3);
          ctx!.fillRect(rx + rw - 3, ry + rh - corner, 3, corner);
        }

        ctx!.restore();
      }

      // ─── 5. ANIMATED LINK CHARACTER SPRITE AT HEAD ────────────────
      if (d.headNode) {
        const targetX = d.headNode.x;
        const targetY = d.headNode.y + d.extraTop;
        const lp = linkPosRef.current;

        const dx = targetX - lp.x;
        const dy = targetY - lp.y;
        const dist = Math.hypot(dx, dy);

        if (prefersReduced || dist < 1.5 || dist > 600) {
          lp.x = targetX;
          lp.y = targetY;
          lp.moving = false;
        } else {
          const speed = Math.min(1, dt * 8.5);
          lp.x += dx * speed;
          lp.y += dy * speed;
          lp.moving = true;
          if (Math.abs(dx) > 1) lp.facingLeft = dx < 0;
        }

        const pSize = d.mini ? 1.5 : 2.5;
        const spriteW = 16 * pSize;
        const spriteH = 16 * pSize;
        const hopY = lp.moving ? -Math.abs(Math.sin(t * 16)) * (d.mini ? 2 : 5) : 0;
        const drawX = lp.x - spriteW / 2;
        const drawY = lp.y - spriteH + (d.mini ? -6 : -10) + hopY;

        // Character contact shadow on pedestal
        ctx!.fillStyle = 'rgba(0,0,0,0.35)';
        ctx!.fillRect(
          Math.round(lp.x - (d.mini ? 6 : 11)),
          Math.round(lp.y - (d.mini ? 7 : 12)),
          d.mini ? 12 : 22,
          d.mini ? 3 : 5
        );

        const frame = lp.moving
          ? Math.floor(t * 10) % 2 === 0
            ? LINK_WALK_A
            : LINK_WALK_B
          : Math.floor(t * 2.2) % 2 === 0
          ? LINK_IDLE_A
          : LINK_IDLE_B;

        drawPixelSprite(ctx!, frame, drawX, drawY, pSize, lp.facingLeft);

        // Little golden fairy companion bobbing beside Link on main canvas
        if (!d.mini) {
          const fx = lp.x + (lp.facingLeft ? -22 : 16) + Math.sin(t * 3.1) * 3;
          const fy = drawY + 2 + Math.cos(t * 4.2) * 3;
          ctx!.fillStyle = 'rgba(255, 240, 150, 0.35)';
          ctx!.beginPath();
          ctx!.arc(fx + 5, fy + 4, 8, 0, Math.PI * 2);
          ctx!.fill();
          drawPixelSprite(ctx!, FAIRY_FRAME, fx, fy, 1.5);
        }
      }

      // ─── 6. PIXEL BRANCH & TAG SIGNPOSTS ──────────────────────────
      const hitBoxes: BranchHitBox[] = [];
      for (const node of d.layout.nodes) {
        const cx = Math.round(node.x);
        const cy = Math.round(node.y + d.extraTop);
        const placeAbove = node.lane <= 0;
        const labels: Array<{ key: string; text: string; bg: string; border: string; fg: string; branchName?: string }> = [];

        const attachedBranch = d.state.head.type === 'branch' ? d.state.head.ref : null;
        if (node.isHead && d.state.head.type === 'detached') {
          labels.push({
            key: 'HEAD-detached',
            text: 'HEAD',
            bg: '#C8931E',
            border: '#171C16',
            fg: '#14110A',
          });
        }

        for (const bName of node.branches) {
          const isHeadBranch = node.isHead && attachedBranch === bName;
          const col = getBranchColor(bName);
          labels.push({
            key: `br:${bName}`,
            text: isHeadBranch ? `★ ${bName}` : bName,
            bg: isHeadBranch ? col : '#FCF9F2',
            border: isHeadBranch ? '#171C16' : col,
            fg: isHeadBranch ? '#FFFFFF' : '#18211C',
            branchName: !isHeadBranch ? bName : undefined,
          });
        }

        for (const tName of node.tags) {
          labels.push({
            key: `tg:${tName}`,
            text: `⚑ ${tName}`,
            bg: '#E8B730',
            border: '#5C4008',
            fg: '#181409',
          });
        }

        const extraLinkClearance = node.isHead && placeAbove ? (d.mini ? 26 : 44) : 0;
        const signH = d.mini ? 15 : 20;
        const gap = d.mini ? 3 : 4;

        labels.forEach((lbl, idx) => {
          const yTop = placeAbove
            ? cy - shrineH / 2 - 12 - extraLinkClearance - idx * (signH + gap) - signH
            : cy + shrineH / 2 + 12 + idx * (signH + gap);

          // Keep inside canvas top boundary
          const clampedY = Math.max(4, Math.min(d.worldH - signH - 4, yTop));

          const box = drawPixelSign(ctx!, lbl.text, cx, clampedY, lbl.bg, lbl.border, lbl.fg, d.mini);
          if (lbl.branchName) {
            hitBoxes.push({ branchName: lbl.branchName, ...box });
          }
        });
      }
      branchHitBoxesRef.current = hitBoxes;

      ctx!.restore();
      rafId = requestAnimationFrame(drawFrame);
    }

    rafId = requestAnimationFrame(drawFrame);
    return () => cancelAnimationFrame(rafId);
  }, []);

  function getCanvasCoords(e: React.MouseEvent<HTMLCanvasElement>): { x: number; y: number } {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * worldW,
      y: ((e.clientY - rect.top) / rect.height) * worldH,
    };
  }

  function findHitNode(x: number, y: number): PositionedNode | null {
    const hitW = 28;
    const hitH = 24;
    for (const node of layout.nodes) {
      if (Math.abs(x - node.x) <= hitW && Math.abs(y - (node.y + extraTop)) <= hitH) {
        return node;
      }
    }
    return null;
  }

  function handlePointerMove(e: React.MouseEvent<HTMLCanvasElement>) {
    if (!interactive) return;
    const { x, y } = getCanvasCoords(e);
    const overBranch = branchHitBoxesRef.current.some(
      (b) => x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h
    );
    const hit = findHitNode(x, y);
    setHoveredId(hit ? hit.id : null);
    if (canvasRef.current) {
      canvasRef.current.style.cursor = overBranch || hit ? 'pointer' : 'default';
    }
  }

  function handleClick(e: React.MouseEvent<HTMLCanvasElement>) {
    if (!interactive) return;
    const { x, y } = getCanvasCoords(e);

    // Clicking a branch signpost switches straight to that branch
    const branchHit = branchHitBoxesRef.current.find(
      (b) => x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h
    );
    if (branchHit) {
      onQuickCommand?.(`git checkout ${branchHit.branchName}`);
      onSelectCommit?.(null);
      return;
    }

    const hit = findHitNode(x, y);
    if (hit) {
      onSelectCommit?.(selectedCommitId === hit.id ? null : hit.id);
    } else {
      onSelectCommit?.(null);
    }
  }

  return (
    <div
      ref={containerRef}
      className={`relative w-full overflow-x-auto overflow-y-hidden select-none bg-[#18211C] ${className}`}
    >
      <canvas
        ref={canvasRef}
        onMouseMove={handlePointerMove}
        onMouseLeave={() => setHoveredId(null)}
        onClick={handleClick}
        style={{
          width: mini ? '100%' : '100%',
          minWidth: mini ? undefined : `${Math.min(worldW, 560)}px`,
          aspectRatio: `${worldW} / ${worldH}`,
          maxHeight: mini ? '185px' : '430px',
          display: 'block',
        }}
        className="pixelated mx-auto"
        role="img"
        aria-label="SNES pixel-art dungeon Git commit graph with Link character"
      />

      {/* Selected commit popover actions (main interactive canvas only) */}
      {interactive && selectedCommitId && state.commits[selectedCommitId] && (
        <div
          className="animate-panel-rise absolute bottom-3 left-3 right-3 sm:right-auto sm:min-w-[320px] rounded-xl border-2 border-[#C89B2B] bg-[#FCF9F2]/98 p-3.5 shadow-xl backdrop-blur-sm"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="flex items-start justify-between gap-3">
            <div>
              <div className="flex items-center gap-2 text-xs text-[#646F66]">
                <span className="font-mono font-semibold text-[#18211C]">
                  {state.commits[selectedCommitId].label}
                </span>
                <span aria-hidden="true">·</span>
                <span>
                  {state.commits[selectedCommitId].parents.length > 1
                    ? 'Sanctuary merge'
                    : state.commits[selectedCommitId].kind === 'copied'
                    ? 'Reforged rune'
                    : state.commits[selectedCommitId].kind === 'revert'
                    ? 'Revert shrine'
                    : 'Commit stone'}
                </span>
              </div>
              <p className="mt-0.5 text-sm font-medium text-[#18211C]">
                {state.commits[selectedCommitId].message}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onSelectCommit?.(null)}
              className="cursor-pointer rounded-md px-2 py-1 text-xs font-medium text-[#646F66] hover:bg-[#EDE5D2] hover:text-[#18211C]"
              aria-label="Close commit details"
            >
              Close
            </button>
          </div>

          {onQuickCommand && (
            <div className="mt-3 flex flex-wrap gap-1.5 border-t border-[#E5DCC5] pt-2.5">
              <button
                type="button"
                onClick={() => {
                  onQuickCommand(`git checkout ${state.commits[selectedCommitId].label}`);
                  onSelectCommit?.(null);
                }}
                className="cursor-pointer whitespace-nowrap rounded-md border border-[#C9B88E] bg-[#F4EFE2] px-2.5 py-1 text-xs font-mono font-medium text-[#18211C] hover:border-[#1E6B47] hover:bg-[#ECF5F0] hover:text-[#1E6B47]"
              >
                checkout
              </button>
              <button
                type="button"
                onClick={() => {
                  onQuickCommand(`git cherry-pick ${state.commits[selectedCommitId].label}`);
                  onSelectCommit?.(null);
                }}
                className="cursor-pointer whitespace-nowrap rounded-md border border-[#C9B88E] bg-[#F4EFE2] px-2.5 py-1 text-xs font-mono font-medium text-[#18211C] hover:border-[#1E6B47] hover:bg-[#ECF5F0] hover:text-[#1E6B47]"
              >
                cherry-pick
              </button>
              <button
                type="button"
                onClick={() => {
                  onQuickCommand(`git revert ${state.commits[selectedCommitId].label}`);
                  onSelectCommit?.(null);
                }}
                className="cursor-pointer whitespace-nowrap rounded-md border border-[#C9B88E] bg-[#F4EFE2] px-2.5 py-1 text-xs font-mono font-medium text-[#18211C] hover:border-[#B83A1E] hover:bg-[#FBF0EC] hover:text-[#B83A1E]"
              >
                revert
              </button>
              <button
                type="button"
                onClick={() => {
                  onQuickCommand(`git reset ${state.commits[selectedCommitId].label}`);
                  onSelectCommit?.(null);
                }}
                className="cursor-pointer whitespace-nowrap rounded-md border border-[#C9B88E] bg-[#F4EFE2] px-2.5 py-1 text-xs font-mono font-medium text-[#18211C] hover:border-[#C26A18] hover:bg-[#FDF3E7] hover:text-[#964D0B]"
              >
                reset here
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
