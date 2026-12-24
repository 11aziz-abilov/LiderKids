'use client';

import { useSyncExternalStore } from 'react';
import { isWinterNow } from './seasonScript';

const SNOW_STORAGE_KEY = 'liderkids_snow';

const noSubscription = () => () => {};

/** False on the server and during hydration */
export function useWinter(): boolean {
  return useSyncExternalStore(noSubscription, () => isWinterNow(), () => false);
}

// ---------- falling snow on / off (children on slow phones can stop it) ----------

const listeners = new Set<() => void>();
let snowOn: boolean | null = null;

function readSnow(): boolean {
  if (snowOn === null) {
    try {
      snowOn = localStorage.getItem(SNOW_STORAGE_KEY) !== 'off';
    } catch {
      snowOn = true;
    }
  }
  return snowOn;
}

export function setSnow(on: boolean) {
  snowOn = on;
  try {
    localStorage.setItem(SNOW_STORAGE_KEY, on ? 'on' : 'off');
  } catch {
    // Private mode: the choice lasts until the page is closed
  }
  listeners.forEach((notify) => notify());
}

export function useSnow(): boolean {
  return useSyncExternalStore(
    (notify) => {
      listeners.add(notify);
      return () => listeners.delete(notify);
    },
    readSnow,
    () => false
  );
}

/** Greeting for the home banner */
export function winterGreeting(now = new Date()): string {
  if (now.getMonth() === 11) {
    const today = new Date(now.getFullYear(), 11, now.getDate());
    const days = Math.round((new Date(now.getFullYear() + 1, 0, 1).getTime() - today.getTime()) / 86_400_000);
    return days === 1 ? 'Ertaga Yangi yil!' : `Yangi yilgacha ${days} kun qoldi`;
  }
  if (now.getMonth() === 0 && now.getDate() <= 14) return `Yangi ${now.getFullYear()}-yil muborak!`;
  return 'Qishki bilim mavsumi';
}
