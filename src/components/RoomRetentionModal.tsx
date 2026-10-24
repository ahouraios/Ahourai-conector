import React, { useState } from 'react';
import { setRoomRetention } from '../utils/api';
import { toPersianDigits } from '../utils/helpers';

interface RoomRetentionModalProps {
  isOpen: boolean;
  onClose: () => void;
  roomId: string;
  roomPin?: string;
  currentRetentionHours: number;
  onRetentionUpdated: (hours: number) => void;
  showToast: (msg: string, type?: 'success' | 'error') => void;
}

export const RoomRetentionModal: React.FC<RoomRetentionModalProps> = ({
  isOpen,
  onClose,
  roomId,
  roomPin,
  currentRetentionHours,
  onRetentionUpdated,
  showToast,
}) => {
  const [selectedHours, setSelectedHours] = useState<number>(currentRetentionHours || 0);
  const [customDays, setCustomDays] = useState<string>(
    currentRetentionHours && currentRetentionHours % 24 === 0 && ![24, 72, 168, 720].includes(currentRetentionHours)
      ? String(currentRetentionHours / 24)
      : ''
  );
  const [isCustom, setIsCustom] = useState<boolean>(
    Boolean(
      currentRetentionHours &&
      currentRetentionHours % 24 === 0 &&
      ![0, 24, 72, 168, 720].includes(currentRetentionHours)
    )
  );
  const [isSaving, setIsSaving] = useState(false);

  if (!isOpen) return null;

  const handlePresetSelect = (hours: number) => {
    setSelectedHours(hours);
    setIsCustom(false);
  };

  const handleCustomChange = (val: string) => {
    setCustomDays(val);
    const parsedDays = parseInt(val, 10);
    if (!isNaN(parsedDays) && parsedDays > 0) {
      setSelectedHours(parsedDays * 24);
    }
  };

  const handleSave = async () => {
    let finalHours = selectedHours;
    if (isCustom) {
      const parsedDays = parseInt(customDays, 10);
      if (isNaN(parsedDays) || parsedDays <= 0) {
        showToast('لطفاً تعداد روز معتبر (بزرگتر از صفر) وارد کنید', 'error');
        return;
      }
      finalHours = parsedDays * 24;
    }

    setIsSaving(true);
    try {
      const res = await setRoomRetention(roomId, finalHours, roomPin);
      onRetentionUpdated(res.retentionHours);
      showToast(res.message, 'success');
      onClose();
    } catch (err: any) {
      showToast(err.message || 'خطا در ثبت تنظیمات انقضا', 'error');
    } finally {
      setIsSaving(false);
    }
  };

  const presets = [
    { hours: 0, label: 'دائمی (بدون انقضا)', sub: 'فایل‌ها هیچ‌گاه خودکار حذف نمی‌شوند', icon: 'all_inclusive' },
    { hours: 24, label: '۲۴ ساعت (یک روز)', sub: 'پیشنهادی برای انتقال موقت و آزادسازی هاست', icon: 'hourglass_top' },
    { hours: 72, label: '۳ روز', sub: 'مناسب پروژه‌ها و تبادل فایل هفتگی', icon: 'calendar_today' },
    { hours: 168, label: '۷ روز (یک هفته)', sub: 'نگهداری به مدت یک هفته کاری', icon: 'date_range' },
    { hours: 720, label: '۳۰ روز (یک ماه)', sub: 'آرشیو موقت ماهانه', icon: 'event_available' },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-200">
      <div className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl border border-slate-100 flex flex-col gap-5">
        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b border-slate-100">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center shadow-xs">
              <span className="material-symbols-outlined text-xl">timer</span>
            </div>
            <div>
              <h3 className="font-bold text-slate-900 text-sm sm:text-base">
                تنظیم انقضای خودکار اتاق #{toPersianDigits(roomId)}
              </h3>
              <p className="text-[11px] text-slate-500">
                پاکسازی خودکار فایل‌ها برای حفظ فضای هاست و امنیت بیشتر
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-xl text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition cursor-pointer"
          >
            <span className="material-symbols-outlined text-lg">close</span>
          </button>
        </div>

        {/* Options List */}
        <div className="flex flex-col gap-2 max-h-[340px] overflow-y-auto pr-1">
          {presets.map((p) => {
            const isSelected = !isCustom && selectedHours === p.hours;
            return (
              <div
                key={p.hours}
                onClick={() => handlePresetSelect(p.hours)}
                className={`p-3.5 rounded-2xl border transition-all cursor-pointer flex items-center justify-between ${
                  isSelected
                    ? 'border-indigo-600 bg-indigo-50/70 shadow-xs'
                    : 'border-slate-200 hover:border-slate-300 hover:bg-slate-50'
                }`}
              >
                <div className="flex items-center gap-3">
                  <div
                    className={`w-8 h-8 rounded-xl flex items-center justify-center text-sm ${
                      isSelected ? 'bg-indigo-600 text-white' : 'bg-slate-100 text-slate-500'
                    }`}
                  >
                    <span className="material-symbols-outlined text-lg">{p.icon}</span>
                  </div>
                  <div>
                    <div className="text-xs font-bold text-slate-800">{p.label}</div>
                    <div className="text-[11px] text-slate-500 mt-0.5">{p.sub}</div>
                  </div>
                </div>

                <div
                  className={`w-5 h-5 rounded-full border-2 flex items-center justify-center ${
                    isSelected ? 'border-indigo-600 bg-indigo-600 text-white' : 'border-slate-300 bg-white'
                  }`}
                >
                  {isSelected && <span className="material-symbols-outlined text-[13px]">check</span>}
                </div>
              </div>
            );
          })}

          {/* Custom Days Option */}
          <div
            onClick={() => setIsCustom(true)}
            className={`p-3.5 rounded-2xl border transition-all cursor-pointer flex flex-col gap-2.5 ${
              isCustom
                ? 'border-indigo-600 bg-indigo-50/70 shadow-xs'
                : 'border-slate-200 hover:border-slate-300 hover:bg-slate-50'
            }`}
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div
                  className={`w-8 h-8 rounded-xl flex items-center justify-center text-sm ${
                    isCustom ? 'bg-indigo-600 text-white' : 'bg-slate-100 text-slate-500'
                  }`}
                >
                  <span className="material-symbols-outlined text-lg">edit_calendar</span>
                </div>
                <div>
                  <div className="text-xs font-bold text-slate-800">تعداد روز دلخواه</div>
                  <div className="text-[11px] text-slate-500">مشخص کردن بازه سفارشی برحسب روز</div>
                </div>
              </div>

              <div
                className={`w-5 h-5 rounded-full border-2 flex items-center justify-center ${
                  isCustom ? 'border-indigo-600 bg-indigo-600 text-white' : 'border-slate-300 bg-white'
                }`}
              >
                {isCustom && <span className="material-symbols-outlined text-[13px]">check</span>}
              </div>
            </div>

            {isCustom && (
              <div className="flex items-center gap-2 pt-1">
                <input
                  type="number"
                  min="1"
                  max="365"
                  value={customDays}
                  onChange={(e) => handleCustomChange(e.target.value)}
                  placeholder="مثلاً: ۵"
                  className="bg-white border border-indigo-300 rounded-xl px-3 py-1.5 text-xs text-slate-800 font-bold w-28 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                />
                <span className="text-xs font-semibold text-slate-600">روز پس از ارسال پاکسازی شود</span>
              </div>
            )}
          </div>
        </div>

        {/* Footer info note */}
        <div className="bg-slate-50 rounded-xl p-3 text-[11px] text-slate-500 border border-slate-200 flex items-start gap-2">
          <span className="material-symbols-outlined text-base text-amber-500 mt-0.5 shrink-0">info</span>
          <span>
            سیستم به طور خودکار هر ۱۰ دقیقه فایل‌ها و پیام‌هایی که عمرشان بیشتر از مدت انتخابی باشد را به طور کامل از هاست حذف می‌کند.
          </span>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100 transition cursor-pointer"
          >
            انصراف
          </button>
          <button
            type="button"
            onClick={handleSave}
            disabled={isSaving}
            className="flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-700 transition shadow-sm active:scale-95 cursor-pointer disabled:opacity-50"
          >
            <span className="material-symbols-outlined text-sm">
              {isSaving ? 'sync' : 'check'}
            </span>
            <span>{isSaving ? 'در حال ثبت...' : 'ذخیره تنظیمات'}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
