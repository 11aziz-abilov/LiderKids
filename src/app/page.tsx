'use client';

import React, { useState, useEffect } from 'react';
import MascotLion from '@/components/MascotLion';
import { HeroLandscape, WinterChips } from '@/components/winter/WinterDecor';
import SubjectCard from '@/components/SubjectCard';
import DailyQuests from '@/components/DailyQuests';
import StreakRewardsSection from '@/components/StreakRewardsSection';
import TodayLessonsWidget from '@/components/schedule/TodayLessonsWidget';
import { useGame, getTodayDateString } from '@/context/GameContext';
import { getDailyPuzzleForDate } from '@/data/dailyPuzzlesData';
import { SUBJECTS, QUIZ_QUESTIONS, LESSONS } from '@/data/mockData';
import { getStoredLearners, refreshLearnersFromCloud, getOrCreateUniqueUserId, ActiveLearner } from '@/data/leaderboardData';
import { Sparkles, Trophy, Flame, Coins, Edit3, Check, Star, User, CreditCard, Swords, Brain, ChevronRight } from 'lucide-react';
import { motion } from 'framer-motion';
import Link from 'next/link';

export default function HomePage() {
  const { progress, setName, setIsRegistrationModalOpen, setIsProfileModalOpen, isTodayPuzzleSolved } = useGame();
  const [isEditingName, setIsEditingName] = useState(false);
  const [tempName, setTempName] = useState(progress.name);
  const [activePeers, setActivePeers] = useState<ActiveLearner[]>([]);

  const todayStr = getTodayDateString();
  const todayPuzzle = getDailyPuzzleForDate(todayStr, progress.grade);

  useEffect(() => {
    const updatePeers = (stored: ActiveLearner[]) => {
      const currentId = getOrCreateUniqueUserId();
      const currentName = progress.profile
        ? `${progress.profile.firstName} ${progress.profile.lastName}`.trim()
        : progress.name;

      const currentLearner: ActiveLearner = {
        id: currentId,
        name: currentName,
        grade: progress.grade,
        gender: progress.profile?.gender || 'boy',
        region: progress.profile?.region || 'Toshkent shahri',
        district: progress.profile?.district || '',
        school: progress.profile?.school || '',
        streaks: progress.streaks,
        coins: progress.coins,
        xp: progress.xp,
        badge: progress.streaks >= 15 ? 'Oltin Chempion' : 'Faol O‘quvchi',
        isCurrentUser: true,
      };

      const peers = stored.filter(
        (s) =>
          Boolean(s) &&
          s.grade === progress.grade &&
          s.id !== currentId &&
          (s.name || '').trim().toLowerCase() !== (currentName || '').trim().toLowerCase()
      );

      const combined = [currentLearner, ...peers].sort((a, b) => b.streaks - a.streaks);
      setActivePeers(combined);
    };

    updatePeers(getStoredLearners());

    refreshLearnersFromCloud().then((cloudList) => {
      if (cloudList && cloudList.length > 0) {
        updatePeers(cloudList);
      }
    });
  }, [progress]);

  const handleSaveName = () => {
    if (tempName.trim()) {
      setName(tempName.trim());
    }
    setIsEditingName(false);
  };

  return (
    <div className="space-y-8 sm:space-y-10 pb-16">
      {/* Hero Welcome Banner */}
      <section className="bg-gradient-to-r from-amber-500 via-orange-500 to-amber-600 winter:from-sky-600 winter:via-blue-700 winter:to-indigo-800 rounded-3xl p-6 sm:p-10 winter:pb-24 sm:winter:pb-24 text-white shadow-xl relative overflow-hidden">
        <HeroLandscape />
        {/* Abstract shapes */}
        <div className="absolute top-0 right-0 -mr-16 -mt-16 w-64 h-64 bg-white/10 rounded-full blur-2xl pointer-events-none" />
        <div className="winter:hidden absolute bottom-0 left-1/3 -mb-10 w-48 h-48 bg-yellow-300/20 rounded-full blur-xl pointer-events-none" />

        <div className="relative z-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 bg-white/20 backdrop-blur-md px-3.5 py-1 rounded-full text-xs sm:text-sm font-black uppercase tracking-wider">
              <Sparkles className="w-4 h-4 text-yellow-200" />
              <span>Prezident Maktabiga 1-qadam</span>
            </div>

            <div className="flex items-center gap-3">
              {isEditingName ? (
                <div className="flex items-center gap-2 mt-1">
                  <input
                    type="text"
                    value={tempName}
                    onChange={(e) => setTempName(e.target.value)}
                    className="text-2xl sm:text-3xl font-black bg-white/30 text-white placeholder-white/70 px-3 py-1 rounded-xl outline-none focus:ring-2 focus:ring-white"
                    placeholder="Ismingizni kiriting"
                    maxLength={15}
                    autoFocus
                  />
                  <button
                    onClick={handleSaveName}
                    className="p-2 bg-white text-orange-600 rounded-xl hover:bg-orange-50 transition"
                  >
                    <Check className="w-5 h-5 font-black" />
                  </button>
                </div>
              ) : (
                <div className="flex items-center gap-3">
                  <h1 className="text-3xl sm:text-4xl lg:text-5xl font-black tracking-tight">
                    Salom, {progress.name}! 👋
                  </h1>
                  <button
                    onClick={() => {
                      setTempName(progress.name);
                      setIsEditingName(true);
                    }}
                    className="p-1.5 bg-white/20 hover:bg-white/30 rounded-xl transition text-white"
                    title="Ismni o‘zgartirish"
                  >
                    <Edit3 className="w-4 h-4" />
                  </button>
                </div>
              )}
            </div>

            <p className="text-amber-100 winter:text-sky-100 text-sm sm:text-base font-medium max-w-xl">
              Prezident maktabiga tayyorgarlik sari bugungi intellektual sarguzashtimizga xush kelibsiz! Testlar yeching, tangalar to‘plang va Sherchangizni rivojlantiring!
            </p>
            <WinterChips />
          </div>

          {/* Quick Stat Pill Cards */}
          <div className="flex flex-row md:flex-col gap-3 w-full md:w-auto">
            <div className="flex-1 min-w-0 md:flex-none flex items-center gap-2 sm:gap-3 bg-white/15 backdrop-blur-md px-2.5 sm:px-4 py-3 rounded-2xl border border-white/20 shadow-inner">
              <div className="w-8 h-8 sm:w-10 sm:h-10 shrink-0 rounded-xl bg-amber-400 text-amber-950 flex items-center justify-center font-bold text-lg shadow">
                🪙
              </div>
              <div>
                <div className="text-[10px] sm:text-xs font-bold text-amber-100 winter:text-sky-100 uppercase">Jami tangalar</div>
                <div className="text-xl font-black">{progress.coins} ta</div>
              </div>
            </div>

            <div className="flex-1 min-w-0 md:flex-none flex items-center gap-2 sm:gap-3 bg-white/15 backdrop-blur-md px-2.5 sm:px-4 py-3 rounded-2xl border border-white/20 shadow-inner">
              <div className="w-8 h-8 sm:w-10 sm:h-10 shrink-0 rounded-xl bg-orange-500 text-white flex items-center justify-center font-bold text-lg shadow">
                🔥
              </div>
              <div>
                <div className="text-[10px] sm:text-xs font-bold text-amber-100 winter:text-sky-100 uppercase">Olovchalar (Streak)</div>
                <div className="text-xl font-black">{progress.streaks} ta</div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Registration Callout / Active Profile Bar */}
      {!progress.profile?.isRegistered ? (
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-gradient-to-r from-amber-500/15 via-orange-500/15 to-yellow-500/15 border-2 border-dashed border-amber-400 dark:border-amber-600 rounded-3xl p-5 sm:p-6 flex flex-col sm:flex-row items-center justify-between gap-4"
        >
          <div className="flex items-center gap-4 text-center sm:text-left">
            <div className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-amber-400 to-orange-500 flex items-center justify-center text-3xl shadow-md shrink-0">
              🦁
            </div>
            <div>
              <h3 className="text-base sm:text-lg font-black text-zinc-900 dark:text-zinc-100 flex items-center gap-2 justify-center sm:justify-start flex-wrap">
                <span>{progress.profile?.isGuest ? 'Siz mehmon rejimidamisiz?' : 'Hali ro‘yxatdan o‘tmadingizmi?'}</span>
                <span className="bg-amber-500 text-white text-xs px-2.5 py-0.5 rounded-full font-bold">
                  +100 🪙 Bonus!
                </span>
              </h3>
              <p className="text-xs sm:text-sm text-zinc-600 dark:text-zinc-400 font-medium mt-0.5">
                {progress.profile?.isGuest
                  ? 'Barcha natijalaringizni doimiy saqlab qolish va Prezident maktabi sovrinlarini yutish uchun to‘liq ro‘yxatdan o‘ting!'
                  : 'O‘quvchi va ota-ona ma‘lumotlarini kiritib, barcha darslar va sovrinlarga ega bo‘ling!'}
              </p>
            </div>
          </div>
          <button
            onClick={() => setIsRegistrationModalOpen(true)}
            className="shrink-0 px-6 py-3 bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 text-white rounded-2xl font-black text-sm shadow-md transition hover:scale-105 active:scale-95 cursor-pointer"
          >
            {progress.profile?.isGuest ? 'To‘liq hisob ochish ✨' : 'Hozir Ro‘yxatdan O‘tish ✨'}
          </button>
        </motion.div>
      ) : (
        <div className="bg-white dark:bg-zinc-900 border-2 border-amber-200/80 dark:border-zinc-800 rounded-2xl p-3.5 px-5 flex flex-wrap items-center justify-between gap-3 text-xs font-bold text-zinc-600 dark:text-zinc-400 shadow-sm">
          <div className="flex flex-wrap items-center gap-2 sm:gap-3">
            <span className="inline-flex items-center gap-1.5 text-emerald-700 dark:text-emerald-300 bg-emerald-100 dark:bg-emerald-950/60 px-2.5 py-1 rounded-xl text-xs font-black">
              <Check className="w-3.5 h-3.5" />
              <span>Ro‘yxatdan o‘tgan</span>
            </span>
            <span>•</span>
            <span className="text-amber-800 dark:text-amber-200 font-extrabold">
              {progress.grade}-sinf ({progress.profile.academicYear || "2026-2027"})
            </span>
            <span>•</span>
            <span className="text-zinc-800 dark:text-zinc-200">
              {progress.profile.region}{progress.profile.district ? `, ${progress.profile.district}` : ''}
            </span>
            <span>•</span>
            <span className="inline-flex items-center gap-1 font-mono text-sky-700 dark:text-sky-300 bg-sky-50 dark:bg-sky-950/60 px-2 py-0.5 rounded-lg border border-sky-200 dark:border-sky-800">
              <span>🤖 Bot:</span>
              <span className="font-black">
                {progress.profile.isBotLinked
                  ? 'Ulangan ✅'
                  : progress.profile.botSyncCode
                  ? `Kod: ${progress.profile.botSyncCode}`
                  : 'Ulanmagan'}
              </span>
            </span>
          </div>
          <button
            onClick={() => setIsProfileModalOpen(true)}
            className="text-amber-600 dark:text-amber-400 hover:underline font-extrabold flex items-center gap-1 cursor-pointer"
          >
            <span>Profilni ko‘rish & sozlash</span>
            <span>→</span>
          </button>
        </div>
      )}

      {/* Bugungi Darslar & Haftalik Jadval */}
      <TodayLessonsWidget />

      {/* Mascot Section */}
      <section>
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <span className="text-2xl">🦁</span>
            <h2 className="text-2xl font-black text-zinc-900 dark:text-white">
              Sening Sherchang (Qahramon)
            </h2>
          </div>
          <span className="text-xs font-bold text-zinc-500 dark:text-zinc-400">
            {progress.grade}-sinf bosqichi
          </span>
        </div>
        <MascotLion />
      </section>

      {/* Uzluksiz Dars Sovrinlari (Streak Rewards) */}
      <StreakRewardsSection />

      {/* Kun Boshqotirmasi (Daily Puzzle Section) */}
      <section className="bg-gradient-to-r from-violet-600 via-purple-600 to-indigo-700 rounded-3xl p-6 sm:p-7 text-white shadow-xl relative overflow-hidden border-2 border-purple-400/30">
        <div className="absolute top-0 right-0 -mr-12 -mt-12 w-48 h-48 bg-white/10 rounded-full blur-xl pointer-events-none" />
        <div className="relative z-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-5">
          <div className="flex items-start sm:items-center gap-4">
            <div className="w-16 h-16 rounded-2xl bg-white/20 backdrop-blur-md flex items-center justify-center text-3xl shrink-0 shadow-lg border border-white/30">
              🧩
            </div>
            <div>
              <div className="inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full bg-white/20 backdrop-blur-md text-xs font-black uppercase tracking-wider text-yellow-300 mb-1">
                <Brain className="w-3.5 h-3.5" />
                <span>Kun Boshqotirmasi (1 kunda 1 dona)</span>
              </div>
              <h3 className="text-xl sm:text-2xl font-black tracking-tight">
                Bugungi Jumboq: {todayPuzzle.title}
              </h3>
              <p className="text-purple-100 text-xs sm:text-sm mt-0.5 max-w-xl font-medium">
                {isTodayPuzzleSolved
                  ? "Bugungi intellektual boshqotirmani muvaffaqiyatli yechdingiz! Ertaga yangi jumboq ochiladi."
                  : `${progress.grade}-sinf uchun maxsus tuzilgan chuqur mantiqiy jumboq. To‘g‘ri yechsangiz +${todayPuzzle.rewardCoins} tanga va +${todayPuzzle.rewardXp} XP beriladi!`}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 w-full md:w-auto justify-between md:justify-end">
            <div className="bg-white/15 backdrop-blur-md px-3.5 py-2 rounded-2xl border border-white/20 text-center">
              <span className="text-[10px] uppercase font-bold text-purple-200 block">Mukofot</span>
              <span className="text-base font-black text-yellow-300">+{todayPuzzle.rewardCoins} 🪙</span>
            </div>

            <Link
              href="/daily-puzzle"
              className={`px-6 py-3 rounded-2xl font-black text-xs sm:text-sm shadow-md transition-all flex items-center gap-2 hover:scale-105 active:scale-95 shrink-0 ${
                isTodayPuzzleSolved
                  ? 'bg-emerald-500 text-white hover:bg-emerald-600'
                  : 'bg-gradient-to-r from-amber-400 to-orange-500 text-white shadow-orange-500/30'
              }`}
            >
              <span>{isTodayPuzzleSolved ? 'Yechimni ko‘rish ✨' : 'Jumboqni yechish 🧠'}</span>
              <ChevronRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </section>

      {/* Event Banners: Katta Respublika Olimpiadasi (Tez kunda) & Shashka Turniri */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Olimpiada Promo Banner */}
        <section className="bg-gradient-to-r from-amber-500 via-orange-500 to-amber-600 rounded-3xl p-5 sm:p-6 text-white shadow-lg flex flex-col justify-between gap-4">
          <div className="flex items-start gap-4">
            <div className="w-14 h-14 rounded-2xl bg-white/20 backdrop-blur-md flex items-center justify-center text-3xl shrink-0 shadow-inner">
              🏆
            </div>
            <div>
              <div className="inline-flex items-center gap-1.5 text-[11px] font-black uppercase tracking-wider text-yellow-200">
                <Trophy className="w-3.5 h-3.5" />
                <span>Katta Respublika Olimpiadasi</span>
                <span className="bg-white text-orange-600 text-[9px] font-black px-1.5 py-0.2 rounded-full uppercase ml-1">
                  Tez kunda
                </span>
              </div>
              <h3 className="text-xl sm:text-2xl font-black mt-0.5">
                Olimpiadaga hozirdan tayyorlaning!
              </h3>
              <p className="text-amber-100 text-xs sm:text-sm mt-0.5 leading-relaxed">
                1–4-sinflar o‘rtasida noutbuk, planshet va oltin kubok uchun onlayn olimpiada boshlanadi.
              </p>
            </div>
          </div>
          <div className="flex items-center justify-between pt-1">
            <span className="text-[11px] font-bold text-yellow-100">
              🎁 Grand Prix: Zamonaviy Noutbuk
            </span>
            <Link
              href="/olimpiada"
              className="px-5 py-2.5 bg-white text-orange-600 hover:bg-orange-50 active:scale-95 transition font-black text-xs sm:text-sm rounded-xl shadow-md shrink-0 flex items-center gap-1.5"
            >
              <span>Batafsil ko‘rish</span>
              <ChevronRight className="w-4 h-4" />
            </Link>
          </div>
        </section>

        {/* Shashka Tournament Promo Banner */}
        <section className="bg-gradient-to-r from-amber-600 via-orange-600 to-yellow-500 rounded-3xl p-5 sm:p-6 text-white shadow-lg flex flex-col justify-between gap-4">
          <div className="flex items-start gap-4">
            <div className="w-14 h-14 rounded-2xl bg-white/20 backdrop-blur-md flex items-center justify-center text-3xl shrink-0 shadow-inner">
              🏁
            </div>
            <div>
              <div className="inline-flex items-center gap-1.5 text-[11px] font-black uppercase tracking-wider text-yellow-200">
                <Swords className="w-3.5 h-3.5" />
                <span>Jonli Bellashuv</span>
                <span className="bg-emerald-500 text-white text-[9px] font-black px-1.5 py-0.2 rounded-full uppercase ml-1">
                  Jonli
                </span>
              </div>
              <h3 className="text-xl sm:text-2xl font-black mt-0.5">
                Respublika Shashka Turniri
              </h3>
              <p className="text-orange-100 text-xs sm:text-sm mt-0.5 leading-relaxed">
                Platformadagi o‘quvchilar bilan jonli shashka o‘ynang, kuboklar to‘plang va Grandmaster bo‘ling!
              </p>
            </div>
          </div>
          <div className="flex items-center justify-between pt-1">
            <span className="text-[11px] font-bold text-yellow-100">
              ⚡ Har bir g‘alabaga: +50 tanga
            </span>
            <Link
              href="/tournament"
              className="px-5 py-2.5 bg-white text-orange-600 hover:bg-orange-50 active:scale-95 transition font-black text-xs sm:text-sm rounded-xl shadow-md shrink-0 flex items-center gap-1.5"
            >
              <span>Turnirga kirish 🏆</span>
              <ChevronRight className="w-4 h-4" />
            </Link>
          </div>
        </section>
      </div>

      {/* 3 Main Directions (Subjects) */}
      <section>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-6">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-2xl">📚</span>
              <h2 className="text-2xl sm:text-3xl font-black text-zinc-900 dark:text-white">
                Asosiy o‘quv yo‘nalishlari
              </h2>
            </div>
            <p className="text-xs sm:text-sm text-zinc-500 dark:text-zinc-400 mt-1">
              Prezident maktabi imtihonlariga tushuvchi asosiy 3 ta fan va ko‘nikmalar
            </p>
          </div>
          <Link
            href="/quiz"
            className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-extrabold text-amber-600 dark:text-amber-400 hover:text-amber-700 underline underline-offset-4"
          >
            <span>Barcha testlarni ko‘rish</span>
            <span>→</span>
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {SUBJECTS.map((subject) => {
            const subjectQuestions = QUIZ_QUESTIONS.filter(
              (q) => q.subjectId === subject.id && q.grade === progress.grade
            );
            const subjectLessons = LESSONS.filter((l) => l.subjectId === subject.id);
            return (
              <SubjectCard
                key={subject.id}
                subject={subject}
                questionCount={subjectQuestions.length}
                lessonCount={subjectLessons.length}
              />
            );
          })}
        </div>
      </section>

      {/* Daily Quests & Motivational Banner */}
      <section className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2">
          <DailyQuests />
        </div>

        {/* Motivational Sidebar */}
        <div className="bg-gradient-to-br from-indigo-500 to-purple-600 rounded-3xl p-6 sm:p-7 text-white shadow-lg flex flex-col justify-between">
          <div>
            <div className="w-12 h-12 rounded-2xl bg-white/20 flex items-center justify-center text-2xl mb-4">
              🎯
            </div>
            <h3 className="text-2xl font-black mb-2">Prezident Maktabiga Tayyorlov Sirlari</h3>
            <p className="text-indigo-100 text-sm leading-relaxed mb-4">
              Har kuni 15 daqiqa muammoli masalalar yechish va mantiqiy fikrlash orqali siz o‘z iqtidoringizni 3 baravar oshirasiz!
            </p>
            <div className="space-y-2 text-xs font-semibold text-indigo-100">
              <div className="flex items-center gap-2">
                <Star className="w-4 h-4 text-yellow-300 fill-yellow-300" />
                <span>Har bir to‘g‘ri test: +10 🪙</span>
              </div>
              <div className="flex items-center gap-2">
                <Flame className="w-4 h-4 text-orange-300 fill-orange-300" />
                <span>Har bir video dars: +1 🔥</span>
              </div>
            </div>
          </div>

          <Link
            href="/quiz"
            className="mt-6 w-full py-3 bg-white hover:bg-indigo-50 text-indigo-700 font-extrabold text-center rounded-2xl shadow-md transition-transform hover:scale-[1.02]"
          >
            Mashg‘ulotni boshlash 🚀
          </Link>
        </div>
      </section>

      {/* Top Leaders by Flames (Olovchalar Reytingi Preview) - Strictly Current Grade Active Peers */}
      <section className="bg-white dark:bg-zinc-900 rounded-3xl p-6 sm:p-8 border-2 border-amber-200 dark:border-zinc-800 shadow-md">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-6">
          <div>
            <div className="inline-flex items-center gap-2 bg-orange-100 dark:bg-orange-950/60 text-orange-600 dark:text-orange-400 px-3 py-1 rounded-full text-xs font-black uppercase tracking-wider mb-2">
              <Flame className="w-4 h-4 fill-orange-500" />
              <span>{progress.grade}-sinf Olovchalar Reytingi</span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-black text-zinc-900 dark:text-white">
              {progress.grade}-Sinf Liderlari Reytingi 🔥
            </h2>
            <p className="text-xs sm:text-sm text-zinc-500 dark:text-zinc-400 mt-1">
              Faqat {progress.grade}-sinfda ta‘lim olayotgan va platformadan foydalanayotgan o‘quvchilar
            </p>
          </div>
          <Link
            href="/leaderboard"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-2xl bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-600 hover:to-amber-600 text-white font-extrabold text-xs sm:text-sm shadow-md shadow-orange-500/20 transition-all hover:scale-105 active:scale-95"
          >
            <Trophy className="w-4 h-4" />
            <span>{progress.grade}-sinf Reytingi</span>
            <span>→</span>
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {activePeers.slice(0, 4).map((student, idx) => {
            const isCurrentUser = student.id === (progress.profile?.phoneNumber || progress.name);
            return (
              <div
                key={student.id}
                className={`p-4 rounded-2xl border-2 flex items-center gap-3 transition-all ${
                  isCurrentUser
                    ? 'bg-gradient-to-r from-amber-500/15 via-orange-500/10 to-amber-500/15 border-amber-500 ring-2 ring-amber-400/20 shadow-sm'
                    : idx === 0
                    ? 'bg-amber-50/70 dark:bg-amber-950/30 border-amber-400 dark:border-amber-700 shadow-sm'
                    : 'bg-zinc-50 dark:bg-zinc-800/60 border-zinc-200 dark:border-zinc-700'
                }`}
              >
                <div
                  className={`w-10 h-10 rounded-xl flex items-center justify-center font-black text-base shrink-0 ${
                    idx === 0
                      ? 'bg-amber-400 text-amber-950 shadow-sm'
                      : idx === 1
                      ? 'bg-slate-300 text-slate-800'
                      : idx === 2
                      ? 'bg-amber-600 text-white'
                      : 'bg-zinc-200 dark:bg-zinc-700 text-zinc-700 dark:text-zinc-200'
                  }`}
                >
                  {idx === 0 ? '🥇' : idx === 1 ? '🥈' : idx === 2 ? '🥉' : `#${idx + 1}`}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    <h4 className="font-black text-sm text-zinc-900 dark:text-white truncate">
                      {student.name}
                    </h4>
                    {isCurrentUser && (
                      <span className="text-[10px] font-black bg-amber-500 text-white px-1.5 py-0.2 rounded-full">
                        Siz
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-zinc-500 dark:text-zinc-400 truncate">
                    {progress.grade}-sinf • {student.region || 'O‘zbekiston'}
                  </p>
                </div>
                <div className="flex items-center gap-1 font-black text-sm text-orange-600 dark:text-orange-400 bg-orange-100 dark:bg-orange-950/80 px-2.5 py-1 rounded-xl shrink-0">
                  <Flame className="w-3.5 h-3.5 fill-orange-500" />
                  <span>{student.streaks}</span>
                </div>
              </div>
            );
          })}

          {/* If only current user is in activePeers, show an invite card */}
          {activePeers.length === 1 && (
            <Link
              href="/leaderboard"
              className="p-4 rounded-2xl border-2 border-dashed border-amber-300 dark:border-zinc-700 bg-amber-50/40 dark:bg-zinc-800/40 hover:bg-amber-100/50 transition flex items-center justify-center text-center col-span-1 sm:col-span-2 lg:col-span-3 text-xs font-bold text-amber-800 dark:text-amber-200 gap-2"
            >
              <Sparkles className="w-4 h-4 text-amber-500" />
              <span>Siz ayni paytda {progress.grade}-sinfda 1-o‘rindasiz! Sinfdoshingizni taklif qilib, olovchalarda bellashing →</span>
            </Link>
          )}
        </div>
      </section>
    </div>
  );
}
