import { useEffect, useRef } from 'react';

interface SnowfallOverlayProps {
  /** 'dark' renders luminous white snowflakes for dark backdrops; 'light' adds a faint icy halo so flakes stay visible over pale winter surfaces. */
  tone?: 'light' | 'dark';
  /** Higher z-index when rendered inside the full-screen splash dialog. */
  className?: string;
}

interface Snowflake {
  x: number;
  y: number;
  r: number;
  speedY: number;
  driftX: number;
  phase: number;
  opacity: number;
}

/**
 * Lightweight, pointer-events-none snowfall canvas that respects prefers-reduced-motion.
 */
export function SnowfallOverlay({ tone = 'light', className = 'z-20' }: SnowfallOverlayProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (motionQuery.matches) return;

    let width = window.innerWidth;
    let height = window.innerHeight;
    let rafId = 0;

    const count = tone === 'dark' ? 56 : 42;
    const flakes: Snowflake[] = [];

    const makeFlake = (randomY: boolean): Snowflake => {
      const depth = Math.random();
      return {
        x: Math.random() * width,
        y: randomY ? Math.random() * height : -10 - Math.random() * 40,
        r: 1.2 + depth * 2.8,
        speedY: 0.35 + depth * 0.95,
        driftX: (Math.random() - 0.5) * 0.35,
        phase: Math.random() * Math.PI * 2,
        opacity: tone === 'dark' ? 0.35 + depth * 0.55 : 0.45 + depth * 0.45,
      };
    };

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    for (let i = 0; i < count; i += 1) {
      flakes.push(makeFlake(true));
    }

    let tick = 0;
    const draw = () => {
      tick += 0.014;
      ctx.clearRect(0, 0, width, height);

      for (let i = 0; i < flakes.length; i += 1) {
        const f = flakes[i];
        f.y += f.speedY;
        f.x += f.driftX + Math.sin(tick + f.phase) * 0.32;

        if (f.y > height + 12) {
          flakes[i] = makeFlake(false);
          continue;
        }
        if (f.x > width + 12) f.x = -10;
        else if (f.x < -12) f.x = width + 10;

        ctx.beginPath();
        ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
        if (tone === 'dark') {
          ctx.fillStyle = `rgba(235, 246, 255, ${f.opacity.toFixed(3)})`;
          ctx.fill();
        } else {
          ctx.fillStyle = `rgba(255, 255, 255, ${Math.min(0.96, f.opacity + 0.1).toFixed(3)})`;
          ctx.fill();
          ctx.strokeStyle = `rgba(130, 174, 210, ${(f.opacity * 0.36).toFixed(3)})`;
          ctx.lineWidth = 0.7;
          ctx.stroke();
        }
      }

      rafId = window.requestAnimationFrame(draw);
    };

    rafId = window.requestAnimationFrame(draw);
    window.addEventListener('resize', resize);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, [tone]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={`pointer-events-none fixed inset-0 h-full w-full ${className}`}
    />
  );
}
