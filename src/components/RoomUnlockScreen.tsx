import React, { useState } from 'react';
import { toPersianDigits } from '../utils/helpers';
import { unlockRoom } from '../utils/api';

interface RoomUnlockScreenProps {
  roomId: string;
  onUnlocked: (pin: string) => void;
  onSwitchRoom: () => void;
  showToast: (msg: string, type?: 'success' | 'error') => void;
}

export const RoomUnlockScreen: React.FC<RoomUnlockScreenProps> = ({
  roomId,
  onUnlocked,
  onSwitchRoom,
  showToast,
}) => {
  const [pin, setPin] = useState('');
  const [showPin, setShowPin] = useState(false);
  const [isVerifying, setIsVerifying] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pin.trim()) {
      setErrorMsg('لطفاً رمز عبور را وارد کنید');
      return;
    }

    try {
      setIsVerifying(true);
      setErrorMsg('');
      const res = await unlockRoom(roomId, pin.trim());
      if (res.success && res.isUnlocked) {
        showToast('اتاق با موفقیت بازگشایی شد', 'success');
        onUnlocked(pin.trim());
      } else {
        setErrorMsg(res.error || 'رمز عبور وارد شده نادرست است');
      }
    } catch (err: any) {
      setErrorMsg(err.message || 'خطا در ارتباط با سرور');
    } finally {
      setIsVerifying(false);
    }
  };

  return (
    <div className="flex flex-col items-center justify-center min-h-[380px] p-4 sm:p-6 text-center">
      <div className="bg-[var(--surface-card)] text-[var(--text-primary)] border border-[var(--border-subtle)] rounded-3xl p-6 sm:p-8 shadow-xl max-w-md w-full flex flex-col items-center gap-5 relative overflow-hidden">
        {/* Decorative Top Gradient Stripe */}
        <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-amber-500 via-indigo-600 to-sky-500" />

        {/* Lock Icon Emblem */}
        <div className="relative">
          <div className="w-16 h-16 rounded-2xl bg-amber-50 dark:bg-amber-950/60 border border-amber-200 dark:border-amber-800 flex items-center justify-center text-amber-600 dark:text-amber-300">
            <span className="material-symbols-outlined text-3xl">lock</span>
          </div>
          <div className="absolute -bottom-1 -right-1 bg-indigo-600 text-white p-1 rounded-full border-2 border-[var(--surface-card)]">
            <span className="material-symbols-outlined text-xs block">key</span>
          </div>
        </div>

        {/* Title & Info */}
        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-1 px-2.5 py-0.5 bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-200 rounded-full border border-indigo-200/80 dark:border-indigo-800 text-[11px] font-mono font-bold tabular-nums">
            <span className="material-symbols-outlined text-[13px]">tag</span>
            <span>اتاق #{toPersianDigits(roomId)}</span>
          </div>
          <h2 className="text-sm sm:text-base font-bold text-[var(--text-primary)] tracking-tight">
            این اتاق با رمز عبور قفل شده است
          </h2>
          <p className="text-[11px] text-[var(--text-muted)] leading-relaxed max-w-xs mx-auto">
            برای مشاهده متن‌ها، فایل‌ها و ارسال پیام جدید در این اتاق، لطفاً رمز عبور را وارد کنید.
          </p>
        </div>

        {/* Error message */}
        {errorMsg && (
          <div className="w-full p-2.5 bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-200 text-[11px] rounded-xl flex items-center justify-center gap-2 border border-rose-200 dark:border-rose-800 font-bold">
            <span className="material-symbols-outlined text-[14px]">error</span>
            <span>{errorMsg}</span>
          </div>
        )}

        {/* Unlock Form */}
        <form onSubmit={handleSubmit} className="w-full space-y-3.5">
          <div className="space-y-1.5 text-right">
            <label className="text-[11px] font-bold text-[var(--text-secondary)] block">
              رمز عبور اتاق:
            </label>
            <div className="flex items-center bg-[var(--surface-subtle)] border border-[var(--border-inner)] rounded-xl px-3 py-2 focus-within:border-indigo-500 focus-within:bg-[var(--surface-card)] transition-all">
              <span className="material-symbols-outlined text-[15px] text-[var(--text-muted)] ml-1.5">
                lock
              </span>
              <input
                type={showPin ? 'text' : 'password'}
                value={pin}
                onChange={(e) => {
                  setPin(e.target.value);
                  if (errorMsg) setErrorMsg('');
                }}
                placeholder="رمز عبور یا پین را وارد کنید..."
                className="bg-transparent border-none outline-none w-full text-xs sm:text-[13px] text-[var(--text-primary)] font-mono ltr-text placeholder:text-[11px] placeholder-[var(--text-muted)] font-semibold"
                dir="ltr"
                autoFocus
              />
              <button
                type="button"
                onClick={() => setShowPin(!showPin)}
                className="text-[var(--text-muted)] hover:text-[var(--text-primary)] p-1 cursor-pointer transition"
                title={showPin ? 'مخفی‌سازی رمز' : 'نمایش رمز'}
              >
                <span className="material-symbols-outlined text-[15px]">
                  {showPin ? 'visibility_off' : 'visibility'}
                </span>
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={isVerifying || !pin.trim()}
            className="w-full bg-gradient-to-r from-sky-600 via-indigo-600 to-indigo-700 hover:from-sky-700 hover:to-indigo-800 text-white py-2.5 px-4 rounded-xl text-xs font-bold flex items-center justify-center gap-2 transition-all active:scale-95 cursor-pointer disabled:opacity-50"
          >
            {isVerifying ? (
              <span className="material-symbols-outlined animate-spin text-[16px]">sync</span>
            ) : (
              <span className="material-symbols-outlined text-[16px]">lock_open</span>
            )}
            <span>ورود و بازگشایی اتاق</span>
          </button>
        </form>

        {/* Switch Room Secondary Button */}
        <div className="border-t border-[var(--border-inner)] w-full pt-3.5">
          <button
            type="button"
            onClick={onSwitchRoom}
            className="text-[11px] text-[var(--text-muted)] hover:text-indigo-600 dark:hover:text-indigo-300 font-bold flex items-center justify-center gap-1.5 mx-auto transition cursor-pointer hover:underline"
          >
            <span className="material-symbols-outlined text-[14px]">meeting_room</span>
            <span>رمز را ندارید؟ تغییر به اتاق دیگر</span>
          </button>
        </div>
      </div>
    </div>
  );
};
