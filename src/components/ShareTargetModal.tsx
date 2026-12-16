import React from 'react';
import { usePWAInstall } from '../utils/usePWAInstall';

interface ShareTargetModalProps {
  isOpen: boolean;
  onClose: () => void;
  roomId: string;
}

export const ShareTargetModal: React.FC<ShareTargetModalProps> = ({
  isOpen,
  onClose,
  roomId: _roomId,
}) => {
  const { isInstallable, isInstalled, install } = usePWAInstall();

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="bg-[var(--surface-card)] text-[var(--text-primary)] rounded-3xl max-w-lg w-full p-5 sm:p-6 shadow-2xl border border-[var(--border-subtle)] flex flex-col gap-4 relative max-h-[92vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          onClick={onClose}
          className="absolute top-4 left-4 text-[var(--text-muted)] hover:text-[var(--text-primary)] bg-[var(--surface-subtle)] hover:bg-[var(--surface-hover)] border border-[var(--border-inner)] p-1.5 rounded-xl transition-all cursor-pointer"
        >
          <span className="material-symbols-outlined text-[18px]">close</span>
        </button>

        {/* Modal Header */}
        <div className="flex items-center gap-3 pr-1">
          <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-sky-500 to-indigo-600 text-white flex items-center justify-center shrink-0">
            <span className="material-symbols-outlined text-xl">share</span>
          </div>
          <div>
            <h3 className="text-xs sm:text-sm font-black text-[var(--text-primary)]">
              ارسال مستقیم از فایل‌منیجر گوشی (Share Target)
            </h3>
            <p className="text-[11px] text-[var(--text-muted)] font-medium mt-0.5">
              افزودن رابط اهورایی به منوی «ارسال» سیستم‌عامل
            </p>
          </div>
        </div>

        {/* Status Banner */}
        <div
          className={`p-3.5 rounded-2xl border text-[11px] leading-relaxed flex items-center gap-3 ${
            isInstalled
              ? 'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-200 dark:border-emerald-800 text-emerald-900 dark:text-emerald-100'
              : 'bg-indigo-50/70 dark:bg-indigo-950/50 border-indigo-200 dark:border-indigo-800 text-indigo-900 dark:text-indigo-100'
          }`}
        >
          <span className={`material-symbols-outlined text-xl shrink-0 ${isInstalled ? 'text-emerald-600 dark:text-emerald-400' : 'text-indigo-600 dark:text-indigo-400'}`}>
            {isInstalled ? 'check_circle' : 'install_mobile'}
          </span>
          <div>
            <span className="font-bold block">
              {isInstalled ? 'اپلیکیشن روی گوشی شما نصب شده است!' : 'برای فعال‌سازی، برنامه را روی گوشی نصب کنید'}
            </span>
            <span className="text-[var(--text-secondary)] text-[10px] block mt-0.5">
              {isInstalled
                ? 'اندروید هم‌اکنون این برنامه را در منوی اشتراک‌گذاری تمام فایل‌ها و گالری نمایش می‌دهد.'
                : 'پس از افزودن به صفحه اصلی، سیستم‌عامل اندروید برنامه را در لیست اشتراک‌گذاری فایل‌ها ثبت می‌کند.'}
            </span>
          </div>
        </div>

        {/* Quick Install Action */}
        {!isInstalled && isInstallable && (
          <button
            onClick={install}
            className="w-full py-2.5 px-4 rounded-2xl bg-gradient-to-r from-indigo-600 to-sky-600 hover:from-indigo-700 hover:to-sky-700 text-white font-bold text-xs flex items-center justify-center gap-2 transition-all active:scale-[0.99] cursor-pointer"
          >
            <span className="material-symbols-outlined text-lg">download_for_offline</span>
            <span>نصب یک‌کلیکه برنامه روی گوشی (PWA)</span>
          </button>
        )}

        {/* Steps */}
        <div className="space-y-2.5">
          <h4 className="text-[11px] font-black text-[var(--text-secondary)] tracking-wide">
            مراحل گام‌به‌گام نحوه استفاده:
          </h4>

          <div className="space-y-2">
            <div className="flex items-start gap-2.5 p-3 rounded-2xl bg-[var(--surface-subtle)] border border-[var(--border-inner)] text-[11px]">
              <span className="w-5 h-5 rounded-full bg-indigo-100 dark:bg-indigo-900/70 text-indigo-700 dark:text-indigo-200 font-black flex items-center justify-center shrink-0 text-[10px]">
                ۱
              </span>
              <div className="text-[var(--text-secondary)] leading-relaxed">
                <strong className="text-[var(--text-primary)] block font-bold mb-0.5">نصب وب‌اپلیکیشن (PWA):</strong>
                در مرورگر کروم یا سامسونگ روی منوی ۳ نقطه بزنید و گزینه{' '}
                <strong className="text-indigo-600 dark:text-indigo-300 font-bold">«نصب برنامه»</strong> یا{' '}
                <strong className="text-indigo-600 dark:text-indigo-300 font-bold">«افزودن به صفحه اصلی»</strong> را انتخاب کنید.
              </div>
            </div>

            <div className="flex items-start gap-2.5 p-3 rounded-2xl bg-[var(--surface-subtle)] border border-[var(--border-inner)] text-[11px]">
              <span className="w-5 h-5 rounded-full bg-indigo-100 dark:bg-indigo-900/70 text-indigo-700 dark:text-indigo-200 font-black flex items-center justify-center shrink-0 text-[10px]">
                ۲
              </span>
              <div className="text-[var(--text-secondary)] leading-relaxed">
                <strong className="text-[var(--text-primary)] block font-bold mb-0.5">انتخاب فایل از فایل‌منیجر یا گالری:</strong>
                وارد فایل‌های شخصی (My Files)، گالری یا هر نرم‌افزار دیگری در گوشی شوید و فایل‌های مورد نظرتان را انتخاب کنید.
              </div>
            </div>

            <div className="flex items-start gap-2.5 p-3 rounded-2xl bg-[var(--surface-subtle)] border border-[var(--border-inner)] text-[11px]">
              <span className="w-5 h-5 rounded-full bg-indigo-100 dark:bg-indigo-900/70 text-indigo-700 dark:text-indigo-200 font-black flex items-center justify-center shrink-0 text-[10px]">
                ۳
              </span>
              <div className="text-[var(--text-secondary)] leading-relaxed">
                <strong className="text-[var(--text-primary)] block font-bold mb-0.5">زدن دکمه «اشتراک‌گذاری / Share»:</strong>
                در لیست بازشده سیستم‌عامل، آیکون <strong className="text-teal-700 dark:text-teal-300 font-bold">«رابط اهورایی»</strong> را انتخاب کنید. فایل‌ها فوراً در اتاق فعال شما قرار گرفته و روی صفحه کامپیوتر یا سیستم‌های متصل ظاهر می‌شوند!
              </div>
            </div>
          </div>
        </div>

        {/* Notice */}
        <div className="p-3 bg-[var(--surface-subtle)] rounded-2xl border border-[var(--border-inner)] text-[10px] text-[var(--text-muted)] leading-normal space-y-1">
          <div className="flex items-center gap-1.5 font-bold text-[var(--text-primary)]">
            <span className="material-symbols-outlined text-[14px] text-amber-500">info</span>
            <span>نکته مهم درباره سیستم‌عامل‌ها:</span>
          </div>
          <p>
            • <strong className="text-[var(--text-primary)]">اندروید:</strong> از نسخه ۸ به بعد در مرورگرهای Chrome، Edge و Samsung Internet به طور کامل پشتیبانی می‌شود.
          </p>
          <p>
            • <strong className="text-[var(--text-primary)]">آیفون (iOS):</strong> اپل اجازه دریافت مستقیم فایل از منوی Share را به وب‌اپلیکیشن‌ها نمی‌دهد؛ اما می‌توانید فایل‌ها را از داخل صفحه با دکمه «انتخاب فایل» آپلود نمایید.
          </p>
        </div>

        <button
          onClick={onClose}
          className="w-full py-2 rounded-xl bg-[var(--surface-subtle)] hover:bg-[var(--surface-hover)] border border-[var(--border-inner)] text-[var(--text-primary)] font-bold text-[11px] transition cursor-pointer"
        >
          متوجه شدم و بستن
        </button>
      </div>
    </div>
  );
};
