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
    <div className="flex flex-col items-center justify-center min-h-[420px] p-4 sm:p-6 text-center">
      <div className="bg-white border border-slate-200/90 rounded-3xl p-6 sm:p-10 shadow-xl max-w-md w-full flex flex-col items-center gap-6 relative overflow-hidden">
        {/* Decorative Top Gradient Stripe */}
        <div className="absolute top-0 left-0 right-0 h-2 bg-gradient-to-r from-amber-500 via-indigo-600 to-sky-500" />

        {/* Lock Icon Emblem */}
        <div className="relative">
          <div className="w-20 h-20 rounded-3xl bg-amber-50 border-2 border-amber-200/80 flex items-center justify-center text-amber-600 shadow-inner">
            <span className="material-symbols-outlined text-4xl">lock</span>
          </div>
          <div className="absolute -bottom-1 -right-1 bg-indigo-600 text-white p-1 rounded-full border-2 border-white shadow-xs">
            <span className="material-symbols-outlined text-sm block">key</span>
          </div>
        </div>

        {/* Title & Info */}
        <div className="space-y-2">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 bg-indigo-50 text-indigo-700 rounded-full border border-indigo-200/60 text-xs font-mono font-bold tabular-nums">
            <span className="material-symbols-outlined text-sm">tag</span>
            <span>اتاق #{toPersianDigits(roomId)}</span>
          </div>
          <h2 className="text-lg sm:text-xl font-bold text-slate-900 tracking-tight">
            این اتاق با رمز عبور قفل شده است
          </h2>
          <p className="text-xs text-slate-500 leading-relaxed max-w-xs">
            برای مشاهده متن‌ها، فایل‌ها و ارسال پیام جدید در این اتاق، لطفاً رمز عبور را وارد کنید.
          </p>
        </div>

        {/* Error message */}
        {errorMsg && (
          <div className="w-full p-3 bg-rose-50 text-rose-700 text-xs rounded-xl flex items-center justify-center gap-2 border border-rose-200 font-bold">
            <span className="material-symbols-outlined text-sm">error</span>
            <span>{errorMsg}</span>
          </div>
        )}

        {/* Unlock Form */}
        <form onSubmit={handleSubmit} className="w-full space-y-4">
          <div className="space-y-1.5 text-right">
            <label className="text-xs font-bold text-slate-800 block">
              رمز عبور اتاق:
            </label>
            <div className="flex items-center bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 focus-within:border-indigo-500 focus-within:bg-white focus-within:ring-2 focus-within:ring-indigo-500/10 transition-all shadow-inner">
              <span className="material-symbols-outlined text-base text-slate-400 mr-1">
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
                className="bg-transparent border-none outline-none w-full text-sm text-slate-900 font-mono ltr-text placeholder:text-xs placeholder:text-slate-400 font-semibold"
                dir="ltr"
                autoFocus
              />
              <button
                type="button"
                onClick={() => setShowPin(!showPin)}
                className="text-slate-400 hover:text-slate-700 p-1 cursor-pointer transition"
                title={showPin ? 'مخفی‌سازی رمز' : 'نمایش رمز'}
              >
                <span className="material-symbols-outlined text-base">
                  {showPin ? 'visibility_off' : 'visibility'}
                </span>
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={isVerifying || !pin.trim()}
            className="w-full bg-gradient-to-r from-sky-600 via-indigo-600 to-indigo-700 hover:from-sky-700 hover:to-indigo-800 text-white py-3 px-4 rounded-xl text-xs sm:text-sm font-bold flex items-center justify-center gap-2 transition-all shadow-xs hover:shadow active:scale-95 cursor-pointer disabled:opacity-50"
          >
            {isVerifying ? (
              <span className="material-symbols-outlined animate-spin text-lg">sync</span>
            ) : (
              <span className="material-symbols-outlined text-lg">lock_open</span>
            )}
            <span>ورود و بازگشایی اتاق</span>
          </button>
        </form>

        {/* Switch Room Secondary Button */}
        <div className="border-t border-slate-200/80 w-full pt-4">
          <button
            type="button"
            onClick={onSwitchRoom}
            className="text-xs text-slate-500 hover:text-indigo-600 font-bold flex items-center justify-center gap-1.5 mx-auto transition cursor-pointer hover:underline"
          >
            <span className="material-symbols-outlined text-sm">meeting_room</span>
            <span>رمز را ندارید؟ تغییر به اتاق دیگر</span>
          </button>
        </div>
      </div>
    </div>
  );
};
