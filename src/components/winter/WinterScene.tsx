'use client';

import React, { useLayoutEffect } from 'react';
import { usePathname } from 'next/navigation';
import { useSnow, useWinter } from '@/lib/season';
import { isWinterNow } from '@/lib/seasonScript';
import Snowfall from './Snowfall';

/** One pine, drawn with its trunk foot at 0,0 */
function Pine({ x, y, s }: { x: number; y: number; s: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <rect x="-4" y="-14" width="8" height="16" className="fill-[#9a7b62] dark:fill-[#33291f]" />
      <path d="M0 -112 L24 -72 H13 L34 -42 H18 L42 -10 H-42 L-18 -42 H-34 L-13 -72 H-24 Z" className="fill-[#7fb3ab] dark:fill-[#1d4650]" />
      <path d="M0 -112 L24 -72 Q12 -80 4 -72 Q-6 -80 -24 -72 Z M13 -72 L34 -42 Q18 -52 6 -43 Q-10 -53 -34 -42 L-13 -72 Q0 -64 13 -72 Z" className="fill-white dark:fill-[#a9c4dc]" />
    </g>
  );
}

/** Snowy hills at the end of every page (never behind text), plus the falling snow */
export default function WinterScene() {
  const winter = useWinter();
  const snow = useSnow();
  const pathname = usePathname();

  // React's dev-only remount wipes attributes set by SEASON_SCRIPT; no-op in production
  useLayoutEffect(() => {
    if (isWinterNow()) document.documentElement.dataset.season = 'winter';
  }, []);

  if (!winter) return null;

  return (
    <>
      <svg
        aria-hidden
        viewBox="0 0 1440 320"
        preserveAspectRatio="xMidYMax slice"
        className="absolute inset-x-0 bottom-36 md:bottom-10 -z-10 h-80 w-full pointer-events-none"
      >
        <path d="M0 170 Q180 70 400 150 T820 120 T1200 140 T1440 90 V320 H0 Z" className="fill-[#d3e6f6] dark:fill-[#13243d]" />
        {[[90, 150, 0.62], [250, 122, 0.8], [470, 160, 0.6], [640, 160, 0.72], [900, 122, 0.8], [1110, 138, 0.62], [1330, 120, 0.8]].map(([x, y, s]) => (
          <Pine key={x} x={x} y={y} s={s} />
        ))}
        <path d="M0 230 Q240 150 520 220 T1010 205 T1440 190 V320 H0 Z" className="fill-[#e9f3fb] dark:fill-[#1a3050]" />
        {[[170, 200, 0.95], [560, 226, 1.05], [790, 222, 0.85], [1230, 192, 1]].map(([x, y, s]) => (
          <Pine key={x} x={x} y={y} s={s} />
        ))}
        <path d="M0 280 Q330 215 700 270 T1440 250 V320 H0 Z" className="fill-white dark:fill-[#233d61]" />
      </svg>
      {/* In front of the cards on the home page; behind them where children read and answer */}
      {snow && <Snowfall className={pathname === '/' ? 'z-30' : '-z-10'} />}
    </>
  );
}
