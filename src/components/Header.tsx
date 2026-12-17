'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useGame } from '@/context/GameContext';
import { useDeviceMode } from '@/context/DeviceModeContext';
import { GradeLevel } from '@/types';
import { Flame, Coins, Volume2, VolumeX, BookOpen, CheckCircle2, Trophy, Crown, User, GraduationCap, ShoppingBag, Smartphone, Tablet, Laptop, Swords } from 'lucide-react';
import { motion } from 'framer-motion';

export default function Header() {
  const pathname = usePathname();
  const { deviceMode, openDeviceSelector } = useDeviceMode();
  const {
    progress,
    setGrade,
    toggleSound,
    setIsRegistrationModalOpen,
    setIsProfileModalOpen,
    setIsSmsModalOpen,
    smsHistory,
    openAiAssistant,
  } = useGame();

  const navLinks: { href: string; label: string; icon: any; badge?: string }[] = [
    { href: '/', label: 'Bosh sahifa', icon: Crown },
    { href: '/quiz', label: 'Testlar', icon: CheckCircle2 },
    { href: '/olimpiada', label: 'Olimpiada', icon: Trophy, badge: 'Tez kunda' },
    { href: '/lessons', label: 'Videodarslar', icon: BookOpen, badge: 'Tez kunda' },
    { href: '/tournament', label: 'Shashka 🏁', icon: Swords },
    { href: '/market', label: 'Market 🛍️', icon: ShoppingBag },
    { href: '/leaderboard', label: 'Reyting 🔥', icon: Flame },
    { href: '/achievements', label: 'Yutuqlar', icon: Trophy },
  ];

  const grades: GradeLevel[] = [1, 2, 3, 4];

  return (
    <header className="sticky top-0 z-50 bg-white/90 dark:bg-zinc-900/90 backdrop-blur-md border-b-2 border-amber-200 dark:border-zinc-800 shadow-sm transition-colors">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-wrap sm:flex-nowrap items-center justify-between py-2 sm:py-0 sm:h-20 gap-x-3 gap-y-2">
          {/* Logo */}
          <Link href="/" className="flex items-center gap-2 group flex-shrink-0">
            <motion.div
              whileHover={{ rotate: [0, -10, 10, 0], scale: 1.1 }}
              className="w-10 h-10 sm:w-12 sm:h-12 bg-gradient-to-tr from-amber-400 to-orange-500 rounded-2xl flex items-center justify-center shadow-md text-2xl"
            >
              🦁
            </motion.div>
            <div className="flex flex-col">
              <span className="text-xl sm:text-2xl font-black tracking-tight text-amber-500 group-hover:text-amber-600 transition-colors">
                Lider<span className="text-orange-500">Kids</span>
              </span>
              <span className="text-[10px] font-bold text-zinc-400 dark:text-zinc-500 uppercase tracking-widest -mt-1 hidden sm:block">
                Prezident Maktabiga Tayyorlov
              </span>
            </div>
          </Link>

          {/* Sinf ko'rsatkichi (O'quv yili davomida faqat o'zining sinfi ko'rinadi) */}
          {progress.profile?.isRegistered ? (
            <div className="flex items-center gap-2 bg-gradient-to-r from-amber-500/10 via-orange-500/10 to-yellow-500/10 dark:bg-zinc-800/90 px-2 sm:px-3.5 py-1 sm:py-1.5 rounded-2xl border-2 border-amber-300 dark:border-zinc-700 shadow-sm shrink-0">
              <div className="w-6 h-6 sm:w-7 sm:h-7 rounded-xl bg-gradient-to-tr from-amber-500 to-orange-500 text-white flex items-center justify-center font-black text-xs shadow-sm">
                {progress.grade}
              </div>
              <div className="hidden sm:flex flex-col">
                <span className="text-xs sm:text-sm font-black text-amber-950 dark:text-amber-200 leading-tight">
                  {progress.grade}-sinf o‘quvchisi
                </span>
                <span className="text-[10px] font-extrabold text-orange-600 dark:text-orange-400">
                  {progress.profile.academicYear || "2026-2027"} o‘quv yili
                </span>
              </div>
            </div>
          ) : (
            <div className="flex items-center bg-amber-50 dark:bg-zinc-800/80 p-1.5 rounded-2xl border-2 border-amber-200 dark:border-zinc-700">
              <span className="text-xs font-black text-amber-900 dark:text-amber-200 px-2 hidden md:inline">
                Sinf:
              </span>
              <div className="flex gap-1">
                {grades.map((g) => {
                  const isActive = progress.grade === g;
                  return (
                    <motion.button
                      key={g}
                      whileTap={{ scale: 0.92 }}
                      onClick={() => setGrade(g)}
                      aria-label={`${g}-sinf`}
                      className={`px-3 py-1 text-xs sm:text-sm font-extrabold rounded-xl transition-all ${
                        isActive
                          ? 'bg-gradient-to-r from-amber-500 to-orange-500 text-white shadow-md shadow-orange-500/30 scale-105'
                          : 'text-zinc-600 dark:text-zinc-400 hover:text-amber-600 hover:bg-white/60 dark:hover:bg-zinc-700/50'
                      }`}
                    >
                      {g}<span className="hidden sm:inline">-sinf</span>
                    </motion.button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Mukofotlar & Sozlamalar */}
          <div className="flex items-center justify-between sm:justify-end gap-2 sm:gap-3 w-full sm:w-auto">
            {/* Coins */}
            <motion.div
              whileHover={{ scale: 1.05 }}
              className="flex items-center gap-1.5 bg-amber-100/80 dark:bg-amber-950/60 text-amber-900 dark:text-amber-200 px-3 py-1.5 rounded-2xl border-2 border-amber-300 dark:border-amber-700 shadow-sm"
              title="Sizning tangalaringiz"
            >
              <Coins className="w-5 h-5 text-amber-500 fill-amber-400 animate-spin-slow" />
              <span className="font-black text-sm sm:text-base">{progress.coins}</span>
            </motion.div>

            {/* Streaks / Fire -> Brend Sovrinlari & Olovchalar */}
            <Link href="/#streak-rewards">
              <motion.div
                whileHover={{ scale: 1.05 }}
                className="flex items-center gap-1.5 bg-orange-100/80 dark:bg-orange-950/60 text-orange-900 dark:text-orange-200 px-3 py-1.5 rounded-2xl border-2 border-orange-300 dark:border-orange-700 shadow-sm cursor-pointer hover:border-orange-500 transition"
                title="LiderKids Brend Sovg‘alari (Ruchka, Kepka, Stakan, Futbolka)"
              >
                <Flame className="w-5 h-5 text-orange-500 fill-orange-500 animate-pulse" />
                <span className="font-black text-sm sm:text-base">{progress.streaks}</span>
              </motion.div>
            </Link>

            {/* Qurilmani tanlash / o'zgartirish */}
            <motion.button
              whileTap={{ scale: 0.9 }}
              whileHover={{ scale: 1.05 }}
              onClick={openDeviceSelector}
              className="flex items-center gap-1.5 p-2 sm:px-2.5 sm:py-1.5 rounded-2xl border-2 border-zinc-200 dark:border-zinc-700 bg-white/80 dark:bg-zinc-800/80 hover:border-amber-400 text-zinc-700 dark:text-zinc-200 transition shadow-sm cursor-pointer"
              title={`Qurilma: ${deviceMode === 'mobile' ? 'Telefon' : deviceMode === 'tablet' ? 'Planshet' : 'Kompyuter'} (O‘zgartirish)`}
            >
              {deviceMode === 'mobile' ? (
                <Smartphone className="w-4 h-4 text-orange-500" />
              ) : deviceMode === 'tablet' ? (
                <Tablet className="w-4 h-4 text-amber-500" />
              ) : (
                <Laptop className="w-4 h-4 text-blue-500" />
              )}
              <span className="hidden xl:inline text-[11px] font-black">
                {deviceMode === 'mobile' ? 'Telefon' : deviceMode === 'tablet' ? 'Planshet' : 'Kompyuter'}
              </span>
            </motion.button>

            {/* Ovoz tugmasi */}
            <motion.button
              whileTap={{ scale: 0.9 }}
              onClick={toggleSound}
              className={`p-2 rounded-2xl border-2 transition-all ${
                progress.soundEnabled
                  ? 'bg-emerald-100 dark:bg-emerald-950/50 border-emerald-300 text-emerald-700 dark:text-emerald-300'
                  : 'bg-zinc-100 dark:bg-zinc-800 border-zinc-300 dark:border-zinc-700 text-zinc-400'
              }`}
              title={progress.soundEnabled ? "Ovoz yoqilgan" : "Ovoz o‘chirilgan"}
            >
              {progress.soundEnabled ? <Volume2 className="w-5 h-5" /> : <VolumeX className="w-5 h-5" />}
            </motion.button>

            {/* Shercha AI Tezkor Yordamchi tugmasi */}
            <motion.button
              whileTap={{ scale: 0.9 }}
              whileHover={{ scale: 1.05 }}
              onClick={() => openAiAssistant()}
              className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-2xl bg-gradient-to-r from-amber-400 via-orange-400 to-amber-500 text-amber-950 font-black text-xs sm:text-sm border-2 border-amber-300 dark:border-amber-500/50 shadow-sm hover:shadow-amber-400/30 transition cursor-pointer"
              title="Shercha AI yordamchisidan so'rang"
            >
              <span className="text-base select-none">🦁</span>
              <span className="hidden md:inline">Shercha AI</span>
            </motion.button>

            {/* Ota-onalar Nazorat Markazi (Telegram Bot) */}
            <motion.button
              whileTap={{ scale: 0.9 }}
              whileHover={{ scale: 1.05 }}
              onClick={() => setIsSmsModalOpen(true)}
              className="relative p-2 rounded-2xl border-2 border-sky-300 dark:border-sky-800 bg-sky-50 dark:bg-sky-950/40 text-sky-600 dark:text-sky-400 hover:bg-sky-100 transition shadow-sm cursor-pointer"
              title="Ota-onalar Nazorat Markazi (Telegram Bot)"
            >
              <Smartphone className="w-5 h-5" />
            </motion.button>

            {/* Profile / Ro'yxatdan o'tish (mobil rejimda pastki menyuda turadi) */}
            {deviceMode === 'mobile' ? null : progress.profile?.isRegistered ? (
              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={() => setIsProfileModalOpen(true)}
                className="flex items-center gap-1.5 bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 text-white px-3 py-1.5 rounded-2xl shadow-sm text-xs sm:text-sm font-extrabold transition cursor-pointer"
                title="Profil ma‘lumotlari va bog‘langan karta"
              >
                <User className="w-4 h-4" />
                <span className="hidden sm:inline max-w-[90px] truncate">
                  {progress.profile.firstName}
                </span>
              </motion.button>
            ) : progress.profile?.isGuest ? (
              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={() => setIsRegistrationModalOpen(true)}
                className="flex items-center gap-1.5 bg-gradient-to-r from-amber-500 via-orange-500 to-amber-600 hover:from-amber-600 hover:to-orange-600 text-white px-3 py-1.5 rounded-2xl shadow-md text-xs sm:text-sm font-black transition cursor-pointer"
                title="To‘liq hisob ochish va 100 tanga olish"
              >
                <span>👤 Mehmon</span>
                <span className="bg-white/25 text-[10px] px-1.5 py-0.5 rounded-full font-black text-yellow-100">
                  Ro‘yxatdan o‘tish
                </span>
              </motion.button>
            ) : (
              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={() => setIsRegistrationModalOpen(true)}
                className="flex items-center gap-1.5 bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-600 hover:to-amber-600 text-white px-3 py-1.5 rounded-2xl shadow-md text-xs sm:text-sm font-black transition animate-pulse cursor-pointer"
                title="Ro‘yxatdan o‘tib 100 tanga oling"
              >
                <span>🦁 Kirish</span>
                <span className="bg-white/20 text-[10px] px-1.5 py-0.5 rounded-full font-bold hidden sm:inline">
                  +100🪙
                </span>
              </motion.button>
            )}
          </div>
        </div>

        {/* Navigation Tabs (Faqat Planshet va Kompyuter rejimida yuqorida turadi, Mobil rejimida esa pastki qulay menyu chiqadi) */}
        {deviceMode !== 'mobile' && (
          <nav className="flex items-center justify-center sm:justify-start gap-2 py-2 overflow-x-auto border-t border-zinc-100 dark:border-zinc-800/80">
            {navLinks.map((link) => {
              const Icon = link.icon;
              const isActive = pathname === link.href;
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  className={`relative flex items-center gap-1.5 px-4 py-1.5 rounded-xl text-xs sm:text-sm font-extrabold transition-all whitespace-nowrap ${
                    isActive
                      ? 'bg-amber-500 text-white shadow-sm'
                      : 'text-zinc-600 dark:text-zinc-400 hover:text-amber-600 dark:hover:text-amber-400 hover:bg-amber-50 dark:hover:bg-zinc-800'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{link.label}</span>
                  {link.badge && (
                    <span className="text-[9px] font-black uppercase tracking-wider px-1.5 py-0.5 rounded-full bg-gradient-to-r from-orange-500 to-amber-500 text-white shadow-xs ml-0.5 shrink-0">
                      {link.badge}
                    </span>
                  )}
                </Link>
              );
            })}
          </nav>
        )}
      </div>
    </header>
  );
}
