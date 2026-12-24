'use client';

import React, { useEffect, useRef } from 'react';

interface Flake {
  x: number;
  y: number;
  /** 0 far .. 1 near: drives size, speed and opacity together */
  depth: number;
  phase: number;
  spin: number;
  crystal: boolean;
}

const SPRITE = 48;
const FRAME_MS = 1000 / 30;

function sprite(draw: (c: CanvasRenderingContext2D) => void) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = SPRITE;
  const c = canvas.getContext('2d')!;
  c.translate(SPRITE / 2, SPRITE / 2);
  draw(c);
  return canvas;
}

/** White with a cold blue edge, so a flake shows on white cards and on coloured banners alike */
function makeSprites(dark: boolean) {
  const edge = dark ? '255,255,255' : '116,168,220';
  const dot = sprite((c) => {
    const g = c.createRadialGradient(0, 0, 0, 0, 0, 22);
    g.addColorStop(0, '#ffffff');
    g.addColorStop(0.5, '#ffffff');
    g.addColorStop(0.68, `rgba(${edge},.6)`);
    g.addColorStop(1, `rgba(${edge},0)`);
    c.fillStyle = g;
    c.fillRect(-24, -24, 48, 48);
  });
  const crystal = sprite((c) => {
    c.lineCap = 'round';
    for (const [width, color] of [[6, `rgba(${edge},.7)`], [2.6, '#ffffff']] as const) {
      c.lineWidth = width;
      c.strokeStyle = color;
      c.beginPath();
      for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI) / 3;
        const at = (r: number, turn: number): [number, number] => [Math.cos(a + turn) * r, Math.sin(a + turn) * r];
        c.moveTo(0, 0);
        c.lineTo(...at(19, 0));
        for (const s of [1, -1]) {
          c.moveTo(...at(10, 0));
          c.lineTo(...at(16.5, s * 0.36));
        }
      }
      c.stroke();
    }
  });
  return { dot, crystal };
}

export default function Snowfall({ className = '' }: { className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current!;
    const ctx = canvas.getContext('2d');
    if (!ctx || matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const sprites = { light: makeSprites(false), dark: makeSprites(true) };
    let flakes: Flake[] = [];
    let w = 0;
    let h = 0;
    const resize = () => {
      // Phones resize the viewport when the address bar hides: keep the flakes, only adjust the count
      w = window.innerWidth;
      h = window.innerHeight;
      const ratio = Math.min(devicePixelRatio || 1, 1.5);
      canvas.width = w * ratio;
      canvas.height = h * ratio;
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      const count = Math.round(Math.min(90, Math.max(28, (w * h) / 13000)));
      flakes = flakes.slice(0, count);
      while (flakes.length < count) {
        const depth = Math.random() ** 1.6;
        flakes.push({
          x: Math.random() * w,
          y: Math.random() * h,
          depth,
          phase: Math.random() * Math.PI * 2,
          spin: (Math.random() - 0.5) * 0.9,
          crystal: depth > 0.35 && Math.random() < 0.55,
        });
      }
    };

    let frame = 0;
    let last = performance.now();
    const tick = (now: number) => {
      frame = requestAnimationFrame(tick);
      if (now - last < FRAME_MS - 2) return;
      const dt = Math.min((now - last) / 1000, 0.1);
      last = now;
      const t = now / 1000;
      const wind = Math.sin(t * 0.17) * 14;
      const { dot, crystal } = sprites[document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light'];
      ctx.clearRect(0, 0, w, h);
      for (const f of flakes) {
        f.y += (22 + f.depth * 52) * dt;
        f.x += (Math.sin(t * 0.8 + f.phase) * 14 + wind) * (0.4 + f.depth) * dt;
        const size = f.crystal ? 13 + f.depth * 11 : 5 + f.depth * 8;
        if (f.y > h + size) {
          f.y = -size;
          f.x = Math.random() * w;
        }
        if (f.x > w + size) f.x = -size;
        else if (f.x < -size) f.x = w + size;
        ctx.globalAlpha = 0.45 + f.depth * 0.45;
        if (f.crystal) {
          ctx.save();
          ctx.translate(f.x, f.y);
          ctx.rotate(t * f.spin + f.phase);
          ctx.drawImage(crystal, -size / 2, -size / 2, size, size);
          ctx.restore();
        } else ctx.drawImage(dot, f.x - size / 2, f.y - size / 2, size, size);
      }
    };
    const run = () => {
      cancelAnimationFrame(frame);
      if (!document.hidden) {
        last = performance.now();
        frame = requestAnimationFrame(tick);
      }
    };

    resize();
    run();
    window.addEventListener('resize', resize);
    document.addEventListener('visibilitychange', run);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('resize', resize);
      document.removeEventListener('visibilitychange', run);
    };
  }, []);

  return <canvas ref={ref} aria-hidden data-snowfall className={`fixed inset-0 h-full w-full pointer-events-none ${className}`} />;
}
