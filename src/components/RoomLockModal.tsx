import React, { useState } from 'react';
import { toPersianDigits } from '../utils/helpers';
import { setRoomLock } from '../utils/api';

interface RoomLockModalProps {
  isOpen: boolean;
  onClose: () => void;
  roomId: string;
  isLocked: boolean;
  onLockUpdated: (newIsLocked: boolean, pin?: string) => void;
  showToast: (msg: string, type?: 'success' | 'error') => void;
}

export const RoomLockModal: React.FC<RoomLockModalProps> = ({
  isOpen,
  onClose,
  roomId,
  isLocked,
  onLockUpdated,
  showToast,
}) => {
  const [activeTab, setActiveTab] = useState<'change' | 'remove'>('change');
  const [currentPin, setCurrentPin] = useState('');
  const [newPin, setNewPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');
  const [showPin, setShowPin] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  if (!isOpen) return null;

  const handleSetOrChangeLock = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    if (isLocked && !currentPin.trim()) {
      setErrorMsg('لطفاً رمز عبور فعلی اتاق را وارد کنید.');
      return;
    }

    if (!newPin.trim()) {
      setErrorMsg('لطفاً رمز عبور جدید را وارد کنید.');
      return;
    }

    if (newPin.trim().length < 3) {
      setErrorMsg('رمز عبور باید حداقل شامل ۳ کاراکتر یا عدد باشد.');
      return;
    }

    if (newPin !== confirmPin) {
      setErrorMsg('رمز عبور جدید با تکرار آن یکسان نیست.');
      return;
    }

    try {
      setIsSubmitting(true);
      const res = await setRoomLock(roomId, isLocked ? currentPin.trim() : undefined, newPin.trim());
      if (res.success) {
        showToast(isLocked ? 'رمز عبور اتاق با موفقیت تغییر کرد' : 'قفل اتاق با موفقیت فعال شد', 'success');
        onLockUpdated(true, newPin.trim());
        onClose();
        resetForm();
      } else {
        setErrorMsg(res.error || 'خطا در ثبت رمز عبور');
      }
    } catch (err: any) {
      setErrorMsg(err.message || 'خطا در برقراری ارتباط با سرور');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleRemoveLock = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    if (!currentPin.trim()) {
      setErrorMsg('لطفاً رمز عبور فعلی را برای حذف قفل وارد نمایید.');
      return;
    }

    try {
      setIsSubmitting(true);
      const res = await setRoomLock(roomId, currentPin.trim(), '');
      if (res.success) {
        showToast('قفل اتاق برداشته شد؛ اکنون اتاق عمومی است', 'success');
        onLockUpdated(false, undefined);
        onClose();
        resetForm();
      } else {
        setErrorMsg(res.error || 'رمز عبور فعلی نادرست است');
      }
    } catch (err: any) {
      setErrorMsg(err.message || 'خطا در حذف قفل اتاق');
    } finally {
      setIsSubmitting(false);
    }
  };

  const resetForm = () => {
    setCurrentPin('');
    setNewPin('');
    setConfirmPin('');
    setErrorMsg('');
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="bg-white border border-slate-200 rounded-2xl w-full max-w-md p-6 shadow-2xl flex flex-col gap-4 text-right transition-all max-h-[90vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-200 pb-3.5">
          <div className="flex items-center gap-2.5 text-slate-900 font-bold text-base">
            <span
              className={`flex items-center justify-center w-8 h-8 rounded-lg ${
                isLocked ? 'bg-amber-50 text-amber-600' : 'bg-indigo-50 text-indigo-600'
              }`}
            >
              <span className="material-symbols-outlined text-lg">
                {isLocked ? 'lock' : 'lock_open'}
              </span>
            </span>
            <span>
              {isLocked
                ? `مدیریت قفل اتاق #${toPersianDigits(roomId)}`
                : `قفل‌گذاری و رمزگذاری اتاق #${toPersianDigits(roomId)}`}
            </span>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition cursor-pointer"
          >
            <span className="material-symbols-outlined">close</span>
          </button>
        </div>

        {/* Current status pill */}
        <div
          className={`p-3 rounded-xl border flex items-center gap-2.5 text-xs ${
            isLocked
              ? 'bg-amber-50/80 border-amber-200 text-amber-950 font-medium'
              : 'bg-indigo-50/80 border-indigo-200 text-indigo-950 font-medium'
          }`}
        >
          <span className="material-symbols-outlined text-base shrink-0">
            {isLocked ? 'lock' : 'lock_open'}
          </span>
          <span>
            {isLocked
              ? 'این اتاق قفل است. محتوای آن فقط با وارد کردن رمز عبور قابل مشاهده و ارسال است.'
              : 'این اتاق در حال حاضر عمومی است. می‌توانید با تعیین رمز، دسترسی به آن را خصوصی و امن کنید.'}
          </span>
        </div>

        {/* Tabs if already locked */}
        {isLocked && (
          <div className="flex gap-2 p-1 bg-slate-100 rounded-xl border border-slate-200">
            <button
              type="button"
              onClick={() => {
                setActiveTab('change');
                setErrorMsg('');
              }}
              className={`flex-1 py-1.5 px-3 rounded-lg text-xs font-bold transition cursor-pointer flex items-center justify-center gap-1.5 ${
                activeTab === 'change'
                  ? 'bg-white text-indigo-700 shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <span className="material-symbols-outlined text-base">key</span>
              <span>تغییر رمز عبور</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setActiveTab('remove');
                setErrorMsg('');
              }}
              className={`flex-1 py-1.5 px-3 rounded-lg text-xs font-bold transition cursor-pointer flex items-center justify-center gap-1.5 ${
                activeTab === 'remove'
                  ? 'bg-white text-rose-700 shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <span className="material-symbols-outlined text-base">lock_open</span>
              <span>حذف قفل و عمومی‌سازی</span>
            </button>
          </div>
        )}

        {/* Error message */}
        {errorMsg && (
          <div className="p-3 bg-rose-50 text-rose-700 text-xs rounded-xl flex items-center gap-2 border border-rose-200 font-bold">
            <span className="material-symbols-outlined text-sm">error</span>
            <span>{errorMsg}</span>
          </div>
        )}

        {/* Form: Set or Change Password */}
        {(!isLocked || activeTab === 'change') && (
          <form onSubmit={handleSetOrChangeLock} className="space-y-3 py-1">
            {isLocked && (
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-800 block">
                  رمز عبور فعلی اتاق:
                </label>
                <div className="flex items-center bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 focus-within:border-indigo-500 focus-within:bg-white focus-within:ring-2 focus-within:ring-indigo-500/10 transition shadow-inner">
                  <input
                    type={showPin ? 'text' : 'password'}
                    value={currentPin}
                    onChange={(e) => setCurrentPin(e.target.value)}
                    placeholder="رمز عبور کنونی"
                    className="bg-transparent border-none outline-none w-full text-xs text-slate-900 font-mono ltr-text font-semibold"
                    dir="ltr"
                    autoFocus
                  />
                </div>
              </div>
            )}

            <div className="space-y-1">
              <label className="text-xs font-bold text-slate-800 block">
                {isLocked ? 'رمز عبور جدید:' : 'تعیین رمز عبور (پین یا متن):'}
              </label>
              <div className="flex items-center bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 focus-within:border-indigo-500 focus-within:bg-white focus-within:ring-2 focus-within:ring-indigo-500/10 transition shadow-inner">
                <input
                  type={showPin ? 'text' : 'password'}
                  value={newPin}
                  onChange={(e) => setNewPin(e.target.value)}
                  placeholder="مثلاً ۱۲۳۴ یا my-secret-key"
                  className="bg-transparent border-none outline-none w-full text-xs text-slate-900 font-mono ltr-text font-semibold"
                  dir="ltr"
                  autoFocus={!isLocked}
                />
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-xs font-bold text-slate-800 block">
                تکرار رمز عبور جدید:
              </label>
              <div className="flex items-center bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 focus-within:border-indigo-500 focus-within:bg-white focus-within:ring-2 focus-within:ring-indigo-500/10 transition shadow-inner">
                <input
                  type={showPin ? 'text' : 'password'}
                  value={confirmPin}
                  onChange={(e) => setConfirmPin(e.target.value)}
                  placeholder="تکرار رمز عبور"
                  className="bg-transparent border-none outline-none w-full text-xs text-slate-900 font-mono ltr-text font-semibold"
                  dir="ltr"
                />
              </div>
            </div>

            <div className="flex items-center justify-between pt-1">
              <label className="flex items-center gap-1.5 text-xs text-slate-600 font-medium cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={showPin}
                  onChange={(e) => setShowPin(e.target.checked)}
                  className="rounded text-indigo-600 focus:ring-0 cursor-pointer"
                />
                <span>نمایش رمز عبور</span>
              </label>
            </div>

            <div className="flex items-center justify-end gap-2 border-t border-slate-200 pt-3 mt-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl transition cursor-pointer"
              >
                انصراف
              </button>
              <button
                type="submit"
                disabled={isSubmitting || !newPin.trim()}
                className="bg-gradient-to-r from-sky-600 via-indigo-600 to-indigo-700 hover:from-sky-700 hover:to-indigo-800 text-white px-5 py-2.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 shadow-2xs active:scale-95 cursor-pointer disabled:opacity-40"
              >
                {isSubmitting ? (
                  <span className="material-symbols-outlined animate-spin text-sm">sync</span>
                ) : (
                  <span className="material-symbols-outlined text-sm">lock</span>
                )}
                <span>{isLocked ? 'تغییر رمز عبور' : 'فعال‌سازی قفل اتاق'}</span>
              </button>
            </div>
          </form>
        )}

        {/* Form: Remove Lock */}
        {isLocked && activeTab === 'remove' && (
          <form onSubmit={handleRemoveLock} className="space-y-3 py-1">
            <div className="space-y-1">
              <label className="text-xs font-bold text-slate-800 block">
                رمز عبور فعلی اتاق جهت تایید حذف:
              </label>
              <div className="flex items-center bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 focus-within:border-rose-500 focus-within:bg-white focus-within:ring-2 focus-within:ring-rose-500/10 transition shadow-inner">
                <input
                  type={showPin ? 'text' : 'password'}
                  value={currentPin}
                  onChange={(e) => setCurrentPin(e.target.value)}
                  placeholder="رمز عبور فعلی"
                  className="bg-transparent border-none outline-none w-full text-xs text-slate-900 font-mono ltr-text font-semibold"
                  dir="ltr"
                  autoFocus
                />
              </div>
              <p className="text-[11px] text-slate-500 leading-relaxed pt-1">
                پس از حذف قفل، هر کاربری با داشتن شناسه #{toPersianDigits(roomId)} می‌تواند بدون نیاز به رمز وارد شود و محتوا را ببیند.
              </p>
            </div>

            <div className="flex items-center justify-between pt-1">
              <label className="flex items-center gap-1.5 text-xs text-slate-600 font-medium cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={showPin}
                  onChange={(e) => setShowPin(e.target.checked)}
                  className="rounded text-rose-600 focus:ring-0 cursor-pointer"
                />
                <span>نمایش رمز عبور</span>
              </label>
            </div>

            <div className="flex items-center justify-end gap-2 border-t border-slate-200 pt-3 mt-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl transition cursor-pointer"
              >
                انصراف
              </button>
              <button
                type="submit"
                disabled={isSubmitting || !currentPin.trim()}
                className="bg-rose-600 hover:bg-rose-700 text-white px-5 py-2.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 shadow-2xs active:scale-95 cursor-pointer disabled:opacity-40"
              >
                {isSubmitting ? (
                  <span className="material-symbols-outlined animate-spin text-sm">sync</span>
                ) : (
                  <span className="material-symbols-outlined text-sm">lock_open</span>
                )}
                <span>حذف قفل و عمومی‌سازی</span>
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
