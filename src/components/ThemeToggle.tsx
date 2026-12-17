'use client';

import React, { useLayoutEffect } from 'react';
import { motion } from 'framer-motion';
import { Moon, Sun } from 'lucide-react';
import { THEME_STORAGE_KEY, resolveTheme } from '@/lib/theme';

/** Day / night switch. The theme lives on <html data-theme>, so the icons are swapped by CSS. */
export default function ThemeToggle() {
  // React's dev-only remount wipes attributes set by THEME_SCRIPT; no-op in production
  useLayoutEffect(() => {
    const root = document.documentElement;
    if (!root.dataset.theme) root.dataset.theme = resolveTheme();
  }, []);

  const toggle = () => {
    const root = document.documentElement;
    const next = root.dataset.theme === 'dark' ? 'light' : 'dark';
    root.dataset.theme = next;
    try {
      localStorage.setItem(THEME_STORAGE_KEY, next);
    } catch {
      // Private mode: the choice lasts until the page is closed
    }
  };

  return (
    <motion.button
      type="button"
      whileTap={{ scale: 0.9 }}
      onClick={toggle}
      className="p-2 rounded-2xl border-2 border-indigo-200 dark:border-amber-700 bg-indigo-50 dark:bg-amber-950/60 text-indigo-600 dark:text-amber-300 transition-colors shadow-sm cursor-pointer"
      title="Kungi / tungi rejim"
      aria-label="Kungi yoki tungi rejimga o‘tish"
    >
      <Moon className="w-5 h-5 dark:hidden" />
      <Sun className="w-5 h-5 hidden dark:block" />
    </motion.button>
  );
}
