import type { Metadata } from 'next';
import { Geist, Geist_Mono } from 'next/font/google';
import './globals.css';
import { GameProvider } from '@/context/GameContext';
import { DeviceModeProvider } from '@/context/DeviceModeContext';
import Header from '@/components/Header';
import RegistrationModal from '@/components/RegistrationModal';
import DeviceSelectorModal from '@/components/DeviceSelectorModal';
import BottomNavigationBar from '@/components/BottomNavigationBar';
import ProfileModal from '@/components/ProfileModal';
import AcademicYearPromotionModal from '@/components/AcademicYearPromotionModal';
import ParentSmsModal from '@/components/ParentSmsModal';
import GlobalStreakModals from '@/components/GlobalStreakModals';
import SherchaAiAssistantModal from '@/components/SherchaAiAssistantModal';
import FloatingAiAssistantButton from '@/components/FloatingAiAssistantButton';
import CustomCursor from '@/components/CustomCursor';
import WinterScene from '@/components/winter/WinterScene';
import { THEME_SCRIPT } from '@/lib/theme';
import { SEASON_SCRIPT } from '@/lib/seasonScript';

const geistSans = Geist({
  variable: '--font-geist-sans',
  subsets: ['latin'],
});

const geistMono = Geist_Mono({
  variable: '--font-geist-mono',
  subsets: ['latin'],
});

export const metadata: Metadata = {
  title: 'LiderKids | Prezident Maktabiga Tayyorlov Platformasi',
  description:
    '1-4 sinf o‘quvchilari uchun gamifikatsiyalashgan ta‘lim platformasi: Matematika, Muammoli masalalar va Tanqidiy fikrlash sirlari.',
  manifest: '/manifest.json',
  icons: {
    icon: '/icon.svg',
    apple: '/icon.svg',
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="uz"
      suppressHydrationWarning
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT + ';' + SEASON_SCRIPT }} />
      </head>
      <body className="relative isolate min-h-full flex flex-col bg-amber-50/30 dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100 selection:bg-amber-400 selection:text-amber-950 font-sans overflow-x-hidden">
        <CustomCursor />
        <WinterScene />
        <DeviceModeProvider>
          <GameProvider>
            <DeviceSelectorModal />
            <RegistrationModal />
            <ProfileModal />
            <ParentSmsModal />
            <AcademicYearPromotionModal />
            <GlobalStreakModals />
            <SherchaAiAssistantModal />
            <FloatingAiAssistantButton />
            <Header />
            <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 pt-4 sm:pt-6 pb-24 md:pb-12 winter:pb-56 md:winter:pb-52">
              {children}
            </main>
            <BottomNavigationBar />
            <footer className="mt-auto border-t-2 border-amber-200 dark:border-zinc-800 winter:border-sky-200 dark:winter:border-sky-900 bg-white/60 dark:bg-zinc-900/60 winter:bg-white dark:winter:bg-slate-900 py-6 text-center text-xs sm:text-sm font-semibold text-zinc-500 dark:text-zinc-400 mb-16 md:mb-0">
              <div className="max-w-7xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <span>🦁</span>
                  <span className="font-extrabold text-amber-600 dark:text-amber-400">
                    LiderKids Ta‘lim Platformasi
                  </span>
                  <span>— Bo‘lajak Prezident maktabi liderlari uchun!</span>
                </div>
                <div className="flex items-center gap-4 text-xs font-bold">
                  <span>🪙 Tangalar yig‘ing</span>
                  <span>•</span>
                  <span>🔥 Olovchalarni oshiring</span>
                  <span>•</span>
                  <span>👑 Qirol Sherga aylaning!</span>
                </div>
              </div>
            </footer>
          </GameProvider>
        </DeviceModeProvider>
      </body>
    </html>
  );
}
