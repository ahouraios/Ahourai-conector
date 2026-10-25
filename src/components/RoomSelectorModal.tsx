import React, { useState } from 'react';
import { createCustomRoom } from '../utils/api';
import { toPersianDigits, saveRoomPin } from '../utils/helpers';

interface RoomSelectorModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentRoomId: string;
  onSwitchRoom: (newRoomId: string, pin?: string) => void;
  showToast?: (message: string, type?: 'success' | 'error') => void;
}

export const RoomSelectorModal: React.FC<RoomSelectorModalProps> = ({
  isOpen,
  onClose,
  currentRoomId,
  onSwitchRoom,
  showToast,
}) => {
  const [activeTab, setActiveTab] = useState<'join' | 'temporary'>('join');

  // Join existing / custom room
  const [inputRoom, setInputRoom] = useState(currentRoomId);

  // Temporary room creation
  const [tempDuration, setTempDuration] = useState<number>(60); // minutes (e.g. 15, 30, 60, 180, 360, 1440)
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
          saveRoomPin(cleanRoom, tempPin.trim());
        }
        onSwitchRoom(cleanRoom, tempPin.trim() || undefined);
        onClose();
      }
    } catch (err: any) {
      showToast?.(err.message || 'خطا در ساخت اتاق موقت', 'error');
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
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/60 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl w-full max-w-md p-5 sm:p-6 shadow-2xl flex flex-col gap-4 text-right transition-all"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
          <div className="flex items-center gap-2.5 text-slate-900 dark:text-white font-bold text-base">
            <span className="flex items-center justify-center w-8 h-8 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400">
              <span className="material-symbols-outlined text-lg">meeting_room</span>
            </span>
            <span>انتخاب یا ساخت اتاق</span>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition cursor-pointer"
          >
            <span className="material-symbols-outlined text-lg">close</span>
          </button>
        </div>

        {/* Tab switch between regular room and temporary room */}
        <div className="flex items-center p-1 bg-slate-100 dark:bg-slate-800 rounded-2xl">
          <button
            type="button"
            onClick={() => setActiveTab('join')}
            className={`flex-1 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer flex items-center justify-center gap-1.5 ${
              activeTab === 'join'
                ? 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-2xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
            }`}
          >
            <span className="material-symbols-outlined text-sm">login</span>
            <span>ورود به اتاق اختصاصی</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('temporary')}
            className={`flex-1 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer flex items-center justify-center gap-1.5 ${
              activeTab === 'temporary'
                ? 'bg-white dark:bg-slate-900 text-purple-600 dark:text-purple-400 shadow-2xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
            }`}
          >
            <span className="material-symbols-outlined text-sm">timer</span>
            <span>ساخت اتاق موقت</span>
          </button>
        </div>

        {/* Tab 1: Join / Regular Room */}
        {activeTab === 'join' && (
          <form onSubmit={handleJoinSubmit} className="space-y-4 py-1">
            <div className="space-y-2">
              <label className="text-xs font-bold text-slate-800 dark:text-slate-200 block">
                شناسه یا شماره اتاق مورد نظر:
              </label>
              <div className="flex items-center gap-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3.5 py-2.5 focus-within:border-indigo-500 focus-within:bg-white dark:focus-within:bg-slate-900 focus-within:ring-2 focus-within:ring-indigo-500/10 transition-all shadow-inner">
                <span className="text-indigo-600 dark:text-indigo-400 font-mono font-bold text-base">#</span>
                <input
                  type="text"
                  value={inputRoom}
                  onChange={(e) => setInputRoom(e.target.value)}
                  placeholder="مثال: 1000 یا work یا secret-space"
                  className="bg-transparent border-none outline-none w-full text-sm text-slate-900 dark:text-white font-mono ltr-text font-semibold"
                  dir="ltr"
                  autoFocus
                />
              </div>

              {/* Security info note */}
              <div className="bg-amber-50 dark:bg-amber-950/40 border border-amber-200/80 dark:border-amber-800/60 rounded-xl p-3 text-[11px] text-amber-900 dark:text-amber-200 leading-relaxed flex items-start gap-2">
                <span className="material-symbols-outlined text-amber-600 text-base shrink-0 mt-0.5">lock</span>
                <span>
                  <b>نکته امنیتی:</b> اگر این اتاق از قبل دارای رمز عبور (PIN) باشد، به محض ورود صفحه قفل فعال می‌شود و محتوا تا زمان ورود رمز صحیح مخفی می‌ماند.
                </span>
              </div>
            </div>

            {/* Buttons */}
            <div className="flex items-center justify-end gap-2 border-t border-slate-200 dark:border-slate-800 pt-3">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-xs font-semibold text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition cursor-pointer"
              >
                انصراف
              </button>
              <button
                type="submit"
                disabled={!inputRoom.trim()}
                className="bg-gradient-to-r from-sky-600 via-indigo-600 to-indigo-700 hover:from-sky-700 hover:to-indigo-800 text-white px-5 py-2.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 shadow-sm active:scale-95 cursor-pointer disabled:opacity-40"
              >
                <span>ورود به اتاق</span>
                <span className="material-symbols-outlined text-base">arrow_forward</span>
              </button>
            </div>
          </form>
        )}

        {/* Tab 2: Temporary Room Creation */}
        {activeTab === 'temporary' && (
          <form onSubmit={handleCreateTemporaryRoom} className="space-y-4 py-1">
            <div className="space-y-3">
              <div>
                <label className="text-xs font-bold text-slate-800 dark:text-slate-200 block mb-1">
                  مدت زمان فعال بودن اتاق موقت:
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {durationOptions.map((opt) => (
                    <button
                      key={opt.minutes}
                      type="button"
                      onClick={() => setTempDuration(opt.minutes)}
                      className={`py-2 px-1 rounded-xl text-xs font-bold border transition cursor-pointer text-center ${
                        tempDuration === opt.minutes
                          ? 'bg-purple-600 text-white border-purple-600 shadow-2xs'
                          : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
                <p className="text-[10px] text-purple-700 dark:text-purple-400 mt-1 font-medium">
                  پس از این مدت، اتاق و تمام فایل‌های آن از هاست به طور کامل محو و پاکسازی می‌شوند.
                </p>
              </div>

              <div>
                <label className="text-xs font-bold text-slate-800 dark:text-slate-200 block mb-1">
                  شناسه یا کد اتاق موقت:
                </label>
                <div className="flex items-center gap-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3.5 py-2 focus-within:border-purple-500 focus-within:bg-white dark:focus-within:bg-slate-900 transition-all shadow-inner">
                  <span className="text-purple-600 font-mono font-bold">#</span>
                  <input
                    type="text"
                    value={tempRoomName}
                    onChange={(e) => setTempRoomName(e.target.value)}
                    placeholder="کد اتاق موقت"
                    className="bg-transparent border-none outline-none w-full text-xs font-mono font-bold ltr-text text-slate-900 dark:text-white"
                    dir="ltr"
                  />
                  <button
                    type="button"
                    onClick={() => setTempRoomName(`temp-${Math.floor(1000 + Math.random() * 9000)}`)}
                    className="text-slate-400 hover:text-purple-600 p-1 cursor-pointer transition"
                    title="تولید شناسه تصادفی جدید"
                  >
                    <span className="material-symbols-outlined text-base">refresh</span>
                  </button>
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-slate-800 dark:text-slate-200 block mb-1">
                  رمز عبور اتاق موقت (اختیاری):
                </label>
                <div className="flex items-center gap-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3.5 py-2 focus-within:border-purple-500 focus-within:bg-white dark:focus-within:bg-slate-900 transition-all shadow-inner">
                  <span className="material-symbols-outlined text-slate-400 text-base">lock</span>
                  <input
                    type="text"
                    value={tempPin}
                    onChange={(e) => setTempPin(e.target.value)}
                    placeholder="رمز ورود (در صورت نیاز)"
                    className="bg-transparent border-none outline-none w-full text-xs font-mono ltr-text text-slate-900 dark:text-white"
                    dir="ltr"
                  />
                </div>
              </div>
            </div>

            {/* Submit */}
            <div className="flex items-center justify-end gap-2 border-t border-slate-200 dark:border-slate-800 pt-3">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-xs font-semibold text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition cursor-pointer"
              >
                انصراف
              </button>
              <button
                type="submit"
                disabled={isCreatingTemp || !tempRoomName.trim()}
                className="bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 text-white px-5 py-2.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 shadow-sm active:scale-95 cursor-pointer disabled:opacity-40"
              >
                <span className="material-symbols-outlined text-base">timer</span>
                <span>{isCreatingTemp ? 'در حال ساخت...' : 'ایجاد و ورود به اتاق موقت'}</span>
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
