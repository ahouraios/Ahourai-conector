import React, { useState, useEffect } from 'react';
import { AhouraiLogo } from './AhouraiLogo';
import { toPersianDigits } from '../utils/helpers';

interface HeaderProps {
  roomId: string;
  appName?: string;
  isConnected: boolean;
  itemCount: number;
  isLocked: boolean;
  isUnlocked: boolean;
  isTemporary?: boolean;
  expiresAt?: number;
  logoUrl?: string;
  onOpenQR: () => void;
  onOpenRoomSelector: () => void;
  onOpenRoomLock: () => void;
  onOpenSettings: () => void;
  onClearAll: () => void;
  onOpenMobileMenu?: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  roomId,
  appName = 'رابط اهورایی',
  isConnected,
  itemCount,
  isLocked,
  isUnlocked: _isUnlocked,
  isTemporary,
  expiresAt,
  logoUrl,
  onOpenQR,
  onOpenRoomSelector,
  onOpenRoomLock,
  onOpenSettings,
  onClearAll,
  onOpenMobileMenu,
}) => {
  const [timeLeftStr, setTimeLeftStr] = useState<string>('');

  useEffect(() => {
    if (!expiresAt) {
      setTimeLeftStr('');
      return;
    }

    const updateTimer = () => {
      const diffMs = expiresAt - Date.now();
      if (diffMs <= 0) {
        setTimeLeftStr('منقضی شد');
        return;
      }
      const totalMinutes = Math.floor(diffMs / (60 * 1000));
      const hours = Math.floor(totalMinutes / 60);
      const mins = totalMinutes % 60;
      if (hours > 0) {
        setTimeLeftStr(`${toPersianDigits(hours)}س و ${toPersianDigits(mins)}د`);
      } else {
        setTimeLeftStr(`${toPersianDigits(mins)} دقیقه`);
      }
    };

    updateTimer();
    const interval = setInterval(updateTimer, 30 * 1000);
    return () => clearInterval(interval);
  }, [expiresAt]);

  return (
    <header className="bg-[var(--surface-card)]/95 backdrop-blur-md border-b border-[var(--border-subtle)] sticky top-0 z-40 transition-colors w-full max-w-full overflow-hidden">
      <div className="flex justify-between items-center w-full px-2.5 sm:px-6 max-w-[1340px] mx-auto h-14 gap-1.5 sm:gap-2">
        {/* Brand & Room Info Zone */}
        <div className="flex items-center gap-1.5 sm:gap-2.5 min-w-0">
          {/* Mobile Drawer Toggle */}
          {onOpenMobileMenu && (
            <button
              type="button"
              onClick={onOpenMobileMenu}
              className="lg:hidden flex items-center justify-center w-8 h-8 rounded-xl bg-[var(--surface-subtle)] hover:bg-[var(--surface-hover)] text-[var(--text-primary)] border border-[var(--border-inner)] transition-all active:scale-95 cursor-pointer shrink-0"
              title="باز کردن منوی راست و دسته‌بندی‌ها"
            >
              <span className="material-symbols-outlined text-[17px]">menu</span>
            </button>
          )}

          <div
            className="flex items-center gap-1.5 cursor-pointer select-none group min-w-0"
            onClick={onOpenSettings}
            title="کلیک برای باز کردن تنظیمات سامانه"
          >
            <AhouraiLogo
              size={30}
              logoUrl={logoUrl}
              onClick={onOpenSettings}
              title="تنظیمات سامانه"
              className="border border-[var(--border-inner)]"
            />
            <div className="flex flex-col min-w-0">
              <span className="text-xs sm:text-sm font-extrabold tracking-tight bg-gradient-to-l from-sky-600 via-indigo-600 to-teal-600 dark:from-sky-300 dark:via-indigo-300 dark:to-teal-300 bg-clip-text text-transparent truncate max-w-[72px] xs:max-w-[115px] sm:max-w-[200px]">
                {appName}
              </span>
            </div>
          </div>

          <div className="h-4 w-[1px] bg-[var(--border-inner)] hidden xs:block mx-0.5 shrink-0" />

          {/* Room Selector Action */}
          <button
            onClick={onOpenRoomSelector}
            className="flex items-center gap-1 bg-[var(--surface-subtle)] hover:bg-[var(--surface-hover)] text-[var(--text-primary)] hover:text-indigo-600 dark:hover:text-indigo-300 px-2 sm:px-2.5 py-1.5 rounded-xl text-[11px] font-bold border border-[var(--border-inner)] transition-all active:scale-95 cursor-pointer shrink-0"
            title="تغییر یا انتخاب اتاق اشتراک‌گذاری"
          >
            <span className="material-symbols-outlined text-[13px] text-indigo-500 dark:text-indigo-400">meeting_room</span>
            <span className="font-mono text-[11px]">#{toPersianDigits(roomId)}</span>
            {isLocked && (
              <span className="material-symbols-outlined text-[13px] text-amber-500 dark:text-amber-400" title="دارای رمز عبور">
                lock
              </span>
            )}
            <span className="material-symbols-outlined text-[13px] text-[var(--text-muted)]">expand_more</span>
          </button>

          {/* Temporary Room Countdown Chip */}
          {isTemporary && timeLeftStr && (
            <div
              className="hidden sm:flex items-center gap-1 px-2 py-1 bg-purple-50 dark:bg-purple-950/50 text-purple-700 dark:text-purple-200 rounded-xl border border-purple-200/90 dark:border-purple-700/70 text-[10px] font-bold shrink-0 animate-pulse"
              title="اتاق موقت دارای زمان انقضا"
            >
              <span className="material-symbols-outlined text-[13px]">timer</span>
              <span>{timeLeftStr}</span>
            </div>
          )}

          {/* Room Lock Button (Desktop toggle) */}
          <button
            onClick={onOpenRoomLock}
            className={`hidden md:flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-[11px] font-bold border transition-all active:scale-95 cursor-pointer shrink-0 ${
              isLocked
                ? 'bg-amber-50 dark:bg-amber-950/50 text-amber-900 dark:text-amber-200 border-amber-300/90 dark:border-amber-700/80 hover:bg-amber-100 dark:hover:bg-amber-900/50'
                : 'bg-[var(--surface-subtle)] text-[var(--text-secondary)] border-[var(--border-inner)] hover:bg-[var(--surface-hover)] hover:text-[var(--text-primary)]'
            }`}
            title={isLocked ? 'این اتاق دارای رمز عبور است' : 'تنظیم رمز عبور برای این اتاق'}
          >
            <span className={`material-symbols-outlined text-[13px] ${isLocked ? 'text-amber-600 dark:text-amber-400' : 'text-[var(--text-muted)]'}`}>
              {isLocked ? 'lock' : 'lock_open'}
            </span>
            <span>{isLocked ? 'دارای رمز' : 'تنظیم رمز'}</span>
          </button>
        </div>

        {/* Action Controls */}
        <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
          {/* Settings Button */}
          <button
            onClick={onOpenSettings}
            className="flex items-center justify-center gap-1 w-8 h-8 sm:w-auto sm:px-2.5 sm:py-1.5 rounded-xl text-[11px] font-bold border border-[var(--border-inner)] bg-[var(--surface-subtle)] hover:bg-[var(--surface-hover)] text-[var(--text-primary)] transition-all active:scale-95 cursor-pointer shrink-0"
            title="تنظیمات سامانه (نام، لوگو، تم، انقضا و خروجی)"
          >
            <span className="material-symbols-outlined text-[15px] text-[var(--text-secondary)]">settings</span>
            <span className="hidden sm:inline">تنظیمات</span>
          </button>

          {/* Mobile QR Connect Button */}
          <button
            onClick={onOpenQR}
            className="flex items-center justify-center gap-1 w-8 h-8 sm:w-auto sm:px-2.5 sm:py-1.5 bg-gradient-to-r from-sky-600 to-indigo-600 hover:from-sky-700 hover:to-indigo-700 text-white text-[11px] font-bold rounded-xl border border-indigo-700/40 transition-all shadow-2xs active:scale-95 cursor-pointer shrink-0"
            title="اسکن بارکد QR برای اتصال سریع گوشی یا سیستم دیگر"
          >
            <span className="material-symbols-outlined text-[15px]">qr_code_scanner</span>
            <span className="hidden md:inline">اتصال با موبایل</span>
          </button>

          {/* Clear Room Content */}
          <button
            onClick={onClearAll}
            disabled={itemCount === 0}
            className={`flex items-center justify-center w-8 h-8 rounded-xl border transition-all active:scale-95 shrink-0 ${
              itemCount > 0
                ? 'bg-rose-50 dark:bg-rose-950/60 hover:bg-rose-100 dark:hover:bg-rose-900/60 text-rose-600 dark:text-rose-300 border-rose-200/90 dark:border-rose-800/80 cursor-pointer'
                : 'bg-[var(--surface-subtle)] text-[var(--text-muted)] border-[var(--border-inner)] cursor-not-allowed opacity-50'
            }`}
            title={itemCount > 0 ? `پاکسازی تمام موارد این اتاق (${toPersianDigits(itemCount)} مورد)` : 'اتاق خالی است'}
          >
            <span className="material-symbols-outlined text-[17px]">delete</span>
          </button>

          {/* Connection Pulse Indicator */}
          <div
            className="flex items-center justify-center w-8 h-8 rounded-xl bg-[var(--surface-subtle)] border border-[var(--border-inner)] shrink-0 select-none"
            title={isConnected ? 'متصل به سرور ابری (همگام‌سازی زنده فعال)' : 'قطع ارتباط با سرور'}
          >
            <span className="relative flex h-2.5 w-2.5">
              {isConnected && (
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
              )}
              <span
                className={`relative inline-flex rounded-full h-2.5 w-2.5 ${
                  isConnected ? 'bg-emerald-500 ring-1 ring-emerald-300 dark:ring-emerald-600' : 'bg-rose-500'
                }`}
              ></span>
            </span>
          </div>
        </div>
      </div>
    </header>
  );
};
