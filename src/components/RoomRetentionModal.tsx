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
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="bg-[var(--surface-card)] text-[var(--text-primary)] rounded-3xl max-w-lg w-full p-5 shadow-2xl border border-[var(--border-subtle)] flex flex-col gap-4"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b border-[var(--border-inner)]">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-300 border border-amber-200 dark:border-amber-800 flex items-center justify-center">
              <span className="material-symbols-outlined text-[18px]">timer</span>
            </div>
            <div>
              <h3 className="font-bold text-[var(--text-primary)] text-xs sm:text-sm">
                تنظیم انقضای خودکار اتاق #{toPersianDigits(roomId)}
              </h3>
              <p className="text-[10px] text-[var(--text-muted)]">
                پاکسازی خودکار فایل‌ها برای حفظ فضای هاست و امنیت بیشتر
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-xl border border-[var(--border-inner)] bg-[var(--surface-subtle)] text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-hover)] transition cursor-pointer"
          >
            <span className="material-symbols-outlined text-[16px]">close</span>
          </button>
        </div>

        {/* Options List */}
        <div className="flex flex-col gap-2 max-h-[340px] overflow-y-auto pl-0.5">
          {presets.map((p) => {
            const isSelected = !isCustom && selectedHours === p.hours;
            return (
              <div
                key={p.hours}
                onClick={() => handlePresetSelect(p.hours)}
                className={`p-3 rounded-2xl border transition-all cursor-pointer flex items-center justify-between ${
                  isSelected
                    ? 'border-indigo-500 bg-indigo-50/70 dark:bg-indigo-950/50'
                    : 'border-[var(--border-inner)] bg-[var(--surface-subtle)] hover:bg-[var(--surface-hover)]'
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <div
                    className={`w-8 h-8 rounded-xl border flex items-center justify-center text-sm ${
                      isSelected
                        ? 'bg-indigo-600 text-white border-indigo-600'
                        : 'bg-[var(--surface-card)] text-[var(--text-muted)] border-[var(--border-inner)]'
                    }`}
                  >
                    <span className="material-symbols-outlined text-[16px]">{p.icon}</span>
                  </div>
                  <div>
                    <div className="text-[11px] sm:text-xs font-bold text-[var(--text-primary)]">{p.label}</div>
                    <div className="text-[10px] text-[var(--text-muted)] mt-0.5">{p.sub}</div>
                  </div>
                </div>

                <div
                  className={`w-4.5 h-4.5 rounded-full border-2 flex items-center justify-center ${
                    isSelected ? 'border-indigo-600 bg-indigo-600 text-white' : 'border-[var(--border-inner)] bg-[var(--surface-card)]'
                  }`}
                >
                  {isSelected && <span className="material-symbols-outlined text-[11px]">check</span>}
                </div>
              </div>
            );
          })}

          {/* Custom Days Option */}
          <div
            onClick={() => setIsCustom(true)}
            className={`p-3 rounded-2xl border transition-all cursor-pointer flex flex-col gap-2 ${
              isCustom
                ? 'border-indigo-500 bg-indigo-50/70 dark:bg-indigo-950/50'
                : 'border-[var(--border-inner)] bg-[var(--surface-subtle)] hover:bg-[var(--surface-hover)]'
            }`}
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div
                  className={`w-8 h-8 rounded-xl border flex items-center justify-center text-sm ${
                    isCustom
                      ? 'bg-indigo-600 text-white border-indigo-600'
                      : 'bg-[var(--surface-card)] text-[var(--text-muted)] border-[var(--border-inner)]'
                  }`}
                >
                  <span className="material-symbols-outlined text-[16px]">edit_calendar</span>
                </div>
                <div>
                  <div className="text-[11px] sm:text-xs font-bold text-[var(--text-primary)]">تعداد روز دلخواه</div>
                  <div className="text-[10px] text-[var(--text-muted)]">مشخص کردن بازه سفارشی برحسب روز</div>
                </div>
              </div>

              <div
                className={`w-4.5 h-4.5 rounded-full border-2 flex items-center justify-center ${
                  isCustom ? 'border-indigo-600 bg-indigo-600 text-white' : 'border-[var(--border-inner)] bg-[var(--surface-card)]'
                }`}
              >
                {isCustom && <span className="material-symbols-outlined text-[11px]">check</span>}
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
                  className="bg-[var(--surface-card)] border border-indigo-400 rounded-xl px-3 py-1.5 text-xs text-[var(--text-primary)] font-bold w-24 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                />
                <span className="text-[11px] font-semibold text-[var(--text-secondary)]">روز پس از ارسال پاکسازی شود</span>
              </div>
            )}
          </div>
        </div>

        {/* Footer info note */}
        <div className="bg-[var(--surface-subtle)] rounded-xl p-2.5 text-[10px] sm:text-[11px] text-[var(--text-muted)] border border-[var(--border-inner)] flex items-start gap-2">
          <span className="material-symbols-outlined text-[15px] text-amber-500 mt-0.5 shrink-0">info</span>
          <span>
            سیستم به طور خودکار هر ۱۰ دقیقه فایل‌ها و پیام‌هایی که عمرشان بیشتر از مدت انتخابی باشد را به طور کامل از هاست حذف می‌کند.
          </span>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center justify-end gap-2 pt-2 border-t border-[var(--border-inner)]">
          <button
            type="button"
            onClick={onClose}
            className="px-3.5 py-1.5 rounded-xl text-[11px] font-bold text-[var(--text-secondary)] bg-[var(--surface-subtle)] hover:bg-[var(--surface-hover)] border border-[var(--border-inner)] transition cursor-pointer"
          >
            انصراف
          </button>
          <button
            type="button"
            onClick={handleSave}
            disabled={isSaving}
            className="flex items-center gap-1.5 px-4 py-1.5 rounded-xl text-[11px] font-bold text-white bg-indigo-600 hover:bg-indigo-700 transition active:scale-95 cursor-pointer disabled:opacity-50"
          >
            <span className="material-symbols-outlined text-[14px]">
              {isSaving ? 'sync' : 'check'}
            </span>
            <span>{isSaving ? 'در حال ثبت...' : 'ذخیره تنظیمات'}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
