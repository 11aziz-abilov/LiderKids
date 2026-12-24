'use client';

import React from 'react';
import { Snowflake } from 'lucide-react';
import { setSnow, useSnow, useWinter, winterGreeting } from '@/lib/season';

// Pieces are shown by the `winter:` CSS variant, so they are already there on the first paint

/** String of lights hanging from the lower edge of the header */
export function Garland() {
  const bulb = (x: number, y: number, color: string) => (
    <g transform={`translate(${x} ${y})`}>
      <circle cy="6" r="8" fill={color} opacity=".28" />
      <rect x="-2" y="-2" width="4" height="4" rx="1" className="fill-emerald-900 dark:fill-emerald-700" />
      <path d="M0 13 C-5 9 -4.5 2 0 1.5 C4.5 2 5 9 0 13 Z" fill={color} />
    </g>
  );
  return (
    <svg aria-hidden className="hidden winter:block absolute inset-x-0 top-full h-7 w-full pointer-events-none">
      <defs>
        <pattern id="garland-wire" width="120" height="28" patternUnits="userSpaceOnUse">
          <path d="M0 0 Q30 15 60 7 T120 0" fill="none" strokeWidth="1.8" className="stroke-emerald-800 dark:stroke-emerald-600" />
        </pattern>
        <pattern id="garland-a" width="120" height="28" patternUnits="userSpaceOnUse">
          {bulb(15, 6, '#ef4444')}
          {bulb(75, 4, '#22c55e')}
        </pattern>
        <pattern id="garland-b" width="120" height="28" patternUnits="userSpaceOnUse">
          {bulb(45, 10, '#facc15')}
          {bulb(103, 1, '#38bdf8')}
        </pattern>
      </defs>
      <rect width="100%" height="28" fill="url(#garland-wire)" />
      <rect width="100%" height="28" fill="url(#garland-a)" className="garland-blink" />
      <rect width="100%" height="28" fill="url(#garland-b)" className="garland-blink [animation-delay:-1.1s]" />
    </svg>
  );
}

/** Knitted hat for the logo */
export function LogoHat() {
  return (
    <svg aria-hidden viewBox="0 0 40 30" className="hidden winter:block absolute -top-2.5 -right-2 w-7 sm:w-8 rotate-[18deg] pointer-events-none drop-shadow-sm">
      <path d="M6 23 C6 9 13 5 20 5 S34 9 34 23 Z" fill="#dc2626" />
      <path d="M13 22 Q13 11 17 7 M20 22 V6 M27 22 Q27 11 23 7" fill="none" stroke="#b91c1c" strokeWidth="1.6" />
      <rect x="3" y="20" width="34" height="8.5" rx="4.2" fill="#ffffff" stroke="#dbe7f3" />
      <circle cx="20" cy="5" r="4.6" fill="#ffffff" stroke="#dbe7f3" />
    </svg>
  );
}

/** Moon, pines and a snowdrift inside the home banner */
export function HeroLandscape() {
  const pine = (x: number, y: number, s: number) => (
    <g key={x} transform={`translate(${x} ${y}) scale(${s})`}>
      <path d="M0 -100 L22 -62 H12 L32 -32 H18 L38 0 H-38 L-18 -32 H-32 L-12 -62 H-22 Z" fill="#17457c" />
      <path d="M0 -100 L22 -62 Q10 -71 2 -63 Q-8 -71 -22 -62 Z M12 -62 L32 -32 Q16 -42 4 -33 Q-10 -43 -32 -32 L-12 -62 Q0 -55 12 -62 Z" fill="#eaf4ff" />
    </g>
  );
  return (
    <div aria-hidden className="hidden winter:block absolute inset-0 pointer-events-none">
      <div className="absolute right-[34%] top-5 hidden lg:block h-14 w-14 rounded-full bg-[#fff7d6] shadow-[0_0_44px_14px_rgba(255,247,214,.38)]" />
      <svg viewBox="0 0 1200 130" preserveAspectRatio="xMidYMax slice" className="absolute inset-x-0 bottom-0 h-24 w-full">
        {pine(70, 104, 0.64)}
        {pine(140, 112, 0.74)}
        {pine(500, 104, 0.6)}
        {pine(560, 110, 0.72)}
        {pine(690, 112, 0.62)}
        {pine(1010, 108, 0.66)}
        {pine(1090, 114, 0.76)}
        <path d="M0 104 Q160 78 340 102 T720 100 T1200 92 V130 H0 Z" fill="#bcdcf7" />
        <path d="M0 116 Q220 94 460 114 T900 112 T1200 106 V130 H0 Z" fill="#ffffff" />
      </svg>
    </div>
  );
}

/** New Year countdown and the snow switch */
export function WinterChips() {
  const winter = useWinter();
  const snow = useSnow();
  if (!winter) return null;
  return (
    <div className="flex flex-wrap items-center gap-2 pt-1">
      <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-3.5 py-1.5 text-xs sm:text-sm font-black text-blue-800 shadow-md">
        <span>🎄</span>
        <span>{winterGreeting()}</span>
      </span>
      <button
        type="button"
        onClick={() => setSnow(!snow)}
        aria-pressed={snow}
        className="inline-flex items-center gap-1.5 rounded-full border border-white/40 bg-white/15 px-3.5 py-1.5 text-xs sm:text-sm font-black text-white transition hover:bg-white/25 active:scale-95 cursor-pointer"
      >
        <Snowflake className={`w-4 h-4 ${snow ? '' : 'opacity-50'}`} />
        <span>{snow ? 'Qorni to‘xtatish' : 'Qor yog‘dirish'}</span>
      </button>
    </div>
  );
}
