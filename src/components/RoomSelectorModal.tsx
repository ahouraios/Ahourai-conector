import React, { useState } from 'react';
import { createCustomRoom } from '../utils/api';
import { toPersianDigits } from '../utils/helpers';

interface RoomSelectorModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentRoomId: string;
  onSwitchRoom: (newRoomId: string, pin?: string) => void;
}

export const RoomSelectorModal: React.FC<RoomSelectorModalProps> = ({
  isOpen,
  onClose,
  currentRoomId,
  onSwitchRoom,
}) => {
  const [activeTab, setActiveTab] = useState<'join' | 'temporary'>('join');

  // Join existing / custom room
  const [inputRoom, setInputRoom] = useState(currentRoomId);

  // Temporary room creation
  const [tempDuration, setTempDuration] = useState<number>(60);
  const [tempRoomName, setTempRoomName] = useState<string>(() => `temp-${Math.floor(1000 + Math.random() * 9000)}`);
  const [tempPin, setTempPin] = useState<string>('');
  const [isCreatingTemp, setIsCreatingTemp] = useState<boolean>(false);

  if (!isOpen) return null;

  const handleJoinSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanRoom = inputRoom.trim().toLowerCase().replace(/[^a-zA-Z0-9_-]/g, '');
    if (cleanRoom) {
      onSwitchRoom(cleanRoom);
      onClose();
    }
  };

  const handleCreateTemporaryRoom = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanRoom = tempRoomName.trim().toLowerCase().replace(/[^a-zA-Z0-9_-]/g, '') || `temp-${Math.floor(1000 + Math.random() * 9000)}`;
    setIsCreatingTemp(true);
    try {
      const res = await createCustomRoom({
        roomId: cleanRoom,
        isTemporary: true,
        durationMinutes: tempDuration,
        pin: tempPin.trim() || undefined,
      });

      if (res.success) {
        if (tempPin.trim()) {
          sessionStorage.setItem(`ahourai_pin_${cleanRoom}`, tempPin.trim());
        }
        onSwitchRoom(cleanRoom, tempPin.trim() || undefined);
        onClose();
      }
    } catch (err: any) {
      alert(err.message || 'خطا در ساخت اتاق موقت');
    } finally {
      setIsCreatingTemp(false);
    }
  };

  const durationOptions = [
    { label: '۱۵ دقیقه', minutes: 15 },
    { label: '۳۰ دقیقه', minutes: 30 },
    { label: '۱ ساعت', minutes: 60 },
    { label: '۳ ساعت', minutes: 180 },
    { label: '۶ ساعت', minutes: 360 },
    { label: '۲۴ ساعت', minutes: 1440 },
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/60 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="bg-[var(--surface-card)] text-[var(--text-primary)] border border-[var(--border-subtle)] rounded-3xl w-full max-w-md p-4 sm:p-5 shadow-2xl flex flex-col gap-3.5 text-right transition-all"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[var(--border-inner)] pb-3">
          <div className="flex items-center gap-2.5">
            <span className="flex items-center justify-center w-8 h-8 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-300 border border-indigo-200/70 dark:border-indigo-800/70">
              <span className="material-symbols-outlined text-[17px]">meeting_room</span>
            </span>
            <div>
              <h3 className="font-bold text-xs sm:text-sm text-[var(--text-primary)]">
                انتخاب یا ساخت اتاق
              </h3>
              <span className="text-[10px] text-[var(--text-muted)] font-mono">
                اتاق فعال: #{toPersianDigits(currentRoomId)}
              </span>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-xl border border-[var(--border-inner)] bg-[var(--surface-subtle)] text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-hover)] transition cursor-pointer"
          >
            <span className="material-symbols-outlined text-[16px]">close</span>
          </button>
        </div>

        {/* Tab switch */}
        <div className="flex items-center p-1 bg-[var(--surface-subtle)] border border-[var(--border-inner)] rounded-2xl">
          <button
            type="button"
            onClick={() => setActiveTab('join')}
            className={`flex-1 py-1.5 rounded-xl text-[11px] font-bold transition cursor-pointer flex items-center justify-center gap-1.5 border ${
              activeTab === 'join'
                ? 'bg-[var(--surface-card)] text-indigo-600 dark:text-indigo-300 border-[var(--border-inner)] shadow-2xs'
                : 'text-[var(--text-secondary)] border-transparent hover:text-[var(--text-primary)]'
            }`}
          >
            <span className="material-symbols-outlined text-[14px]">login</span>
            <span>ورود به اتاق اختصاصی</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('temporary')}
            className={`flex-1 py-1.5 rounded-xl text-[11px] font-bold transition cursor-pointer flex items-center justify-center gap-1.5 border ${
              activeTab === 'temporary'
                ? 'bg-[var(--surface-card)] text-purple-600 dark:text-purple-300 border-[var(--border-inner)] shadow-2xs'
                : 'text-[var(--text-secondary)] border-transparent hover:text-[var(--text-primary)]'
            }`}
          >
            <span className="material-symbols-outlined text-[14px]">timer</span>
            <span>ساخت اتاق موقت</span>
          </button>
        </div>

        {/* Tab 1: Join / Regular Room */}
        {activeTab === 'join' && (
          <form onSubmit={handleJoinSubmit} className="space-y-3.5 py-1">
            <div className="space-y-2">
              <label className="text-[11px] font-bold text-[var(--text-secondary)] block">
                شناسه یا شماره اتاق مورد نظر:
              </label>
              <div className="flex items-center gap-2 bg-[var(--surface-subtle)] border border-[var(--border-inner)] rounded-xl px-3 py-2 focus-within:border-indigo-500 focus-within:bg-[var(--surface-card)] focus-within:ring-2 focus-within:ring-indigo-500/15 transition-all">
                <span className="text-indigo-600 dark:text-indigo-400 font-mono font-bold text-sm">#</span>
                <input
                  type="text"
                  value={inputRoom}
                  onChange={(e) => setInputRoom(e.target.value)}
                  placeholder="مثال: 1000 یا work یا secret-space"
                  className="bg-transparent border-none outline-none w-full text-xs sm:text-[13px] text-[var(--text-primary)] placeholder-[var(--text-muted)] font-mono ltr-text font-semibold"
                  dir="ltr"
                  autoFocus
                />
              </div>

              <div className="bg-amber-50 dark:bg-amber-950/50 border border-amber-200/90 dark:border-amber-800/70 rounded-xl p-2.5 text-[10px] sm:text-[11px] text-amber-900 dark:text-amber-200 leading-relaxed flex items-start gap-2">
                <span className="material-symbols-outlined text-amber-600 dark:text-amber-400 text-[15px] shrink-0 mt-0.5">lock</span>
                <span>
                  <b>نکته امنیتی:</b> اگر این اتاق از قبل دارای رمز عبور (PIN) باشد، به محض ورود صفحه قفل فعال می‌شود و محتوا تا زمان ورود رمز صحیح مخفی می‌ماند.
                </span>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 border-t border-[var(--border-inner)] pt-3">
              <button
                type="button"
                onClick={onClose}
                className="px-3.5 py-1.5 text-[11px] font-semibold text-[var(--text-secondary)] bg-[var(--surface-subtle)] hover:bg-[var(--surface-hover)] border border-[var(--border-inner)] rounded-xl transition cursor-pointer"
              >
                انصراف
              </button>
              <button
                type="submit"
                disabled={!inputRoom.trim()}
                className="bg-gradient-to-r from-sky-600 via-indigo-600 to-indigo-700 hover:from-sky-700 hover:to-indigo-800 text-white px-4 py-2 rounded-xl text-[11px] font-bold transition flex items-center gap-1.5 shadow-2xs active:scale-95 cursor-pointer disabled:opacity-40"
              >
                <span>ورود به اتاق</span>
                <span className="material-symbols-outlined text-[15px]">arrow_forward</span>
              </button>
            </div>
          </form>
        )}

        {/* Tab 2: Temporary Room Creation */}
        {activeTab === 'temporary' && (
          <form onSubmit={handleCreateTemporaryRoom} className="space-y-3.5 py-1">
            <div className="space-y-3">
              <div>
                <label className="text-[11px] font-bold text-[var(--text-secondary)] block mb-1">
                  مدت زمان فعال بودن اتاق موقت:
                </label>
                <div className="grid grid-cols-3 gap-1.5">
                  {durationOptions.map((opt) => (
                    <button
                      key={opt.minutes}
                      type="button"
                      onClick={() => setTempDuration(opt.minutes)}
                      className={`py-1.5 px-1 rounded-xl text-[11px] font-bold border transition cursor-pointer text-center ${
                        tempDuration === opt.minutes
                          ? 'bg-purple-600 text-white border-purple-600 shadow-2xs'
                          : 'bg-[var(--surface-subtle)] border-[var(--border-inner)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-hover)]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
                <p className="text-[10px] text-purple-700 dark:text-purple-300 mt-1 font-medium">
                  پس از این مدت، اتاق و تمام فایل‌های آن از هاست به طور کامل محو و پاکسازی می‌شوند.
                </p>
              </div>

              <div>
                <label className="text-[11px] font-bold text-[var(--text-secondary)] block mb-1">
                  شناسه یا کد اتاق موقت:
                </label>
                <div className="flex items-center gap-2 bg-[var(--surface-subtle)] border border-[var(--border-inner)] rounded-xl px-3 py-1.5 focus-within:border-purple-500 focus-within:bg-[var(--surface-card)] transition-all">
                  <span className="text-purple-600 dark:text-purple-400 font-mono font-bold">#</span>
                  <input
                    type="text"
                    value={tempRoomName}
                    onChange={(e) => setTempRoomName(e.target.value)}
                    placeholder="کد اتاق موقت"
                    className="bg-transparent border-none outline-none w-full text-xs font-mono font-bold ltr-text text-[var(--text-primary)]"
                    dir="ltr"
                  />
                  <button
                    type="button"
                    onClick={() => setTempRoomName(`temp-${Math.floor(1000 + Math.random() * 9000)}`)}
                    className="text-[var(--text-muted)] hover:text-purple-600 dark:hover:text-purple-300 p-1 cursor-pointer transition"
                    title="تولید شناسه تصادفی جدید"
                  >
                    <span className="material-symbols-outlined text-[15px]">refresh</span>
                  </button>
                </div>
              </div>

              <div>
                <label className="text-[11px] font-bold text-[var(--text-secondary)] block mb-1">
                  رمز عبور اتاق موقت (اختیاری):
                </label>
                <div className="flex items-center gap-2 bg-[var(--surface-subtle)] border border-[var(--border-inner)] rounded-xl px-3 py-1.5 focus-within:border-purple-500 focus-within:bg-[var(--surface-card)] transition-all">
                  <span className="material-symbols-outlined text-[var(--text-muted)] text-[15px]">lock</span>
                  <input
                    type="text"
                    value={tempPin}
                    onChange={(e) => setTempPin(e.target.value)}
                    placeholder="رمز ورود (در صورت نیاز)"
                    className="bg-transparent border-none outline-none w-full text-xs font-mono ltr-text text-[var(--text-primary)] placeholder-[var(--text-muted)]"
                    dir="ltr"
                  />
                </div>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 border-t border-[var(--border-inner)] pt-3">
              <button
                type="button"
                onClick={onClose}
                className="px-3.5 py-1.5 text-[11px] font-semibold text-[var(--text-secondary)] bg-[var(--surface-subtle)] hover:bg-[var(--surface-hover)] border border-[var(--border-inner)] rounded-xl transition cursor-pointer"
              >
                انصراف
              </button>
              <button
                type="submit"
                disabled={isCreatingTemp || !tempRoomName.trim()}
                className="bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 text-white px-4 py-2 rounded-xl text-[11px] font-bold transition flex items-center gap-1.5 shadow-2xs active:scale-95 cursor-pointer disabled:opacity-40"
              >
                <span className="material-symbols-outlined text-[15px]">timer</span>
                <span>{isCreatingTemp ? 'در حال ساخت...' : 'ایجاد و ورود به اتاق موقت'}</span>
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
