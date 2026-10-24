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
  const { isInstallable, isInstalled, isIOS, isAndroid, install } = usePWAInstall();

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-fade-in">
      <div 
        className="bg-white rounded-3xl max-w-lg w-full p-6 sm:p-7 shadow-2xl border border-slate-100 flex flex-col gap-5 relative max-h-[92vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-5 left-5 text-slate-400 hover:text-slate-600 bg-slate-100 hover:bg-slate-200 p-2 rounded-full transition-all cursor-pointer"
        >
          <span className="material-symbols-outlined text-xl">close</span>
        </button>

        {/* Modal Header */}
        <div className="flex items-center gap-3 pr-1">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-sky-500 to-indigo-600 text-white flex items-center justify-center shadow-md">
            <span className="material-symbols-outlined text-2xl">share</span>
          </div>
          <div>
            <h3 className="text-lg font-black text-slate-800">
              ارسال مستقیم از فایل‌منیجر گوشی (Share Target)
            </h3>
            <p className="text-xs text-slate-500 font-medium mt-0.5">
              افزودن رابط اهورایی به منوی «ارسال» سیستم‌عامل
            </p>
          </div>
        </div>

        {/* Status Banner */}
        <div className={`p-4 rounded-2xl border text-xs leading-relaxed flex items-center gap-3 ${
          isInstalled
            ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
            : 'bg-indigo-50/70 border-indigo-200 text-indigo-900'
        }`}>
          <span className={`material-symbols-outlined text-2xl shrink-0 ${isInstalled ? 'text-emerald-600' : 'text-indigo-600'}`}>
            {isInstalled ? 'check_circle' : 'install_mobile'}
          </span>
          <div>
            <span className="font-bold block">
              {isInstalled ? 'اپلیکیشن روی گوشی شما نصب شده است!' : 'برای فعال‌سازی، برنامه را روی گوشی نصب کنید'}
            </span>
            <span className="text-slate-600 text-[11px] block mt-0.5">
              {isInstalled
                ? 'اندروید هم‌اکنون این برنامه را در منوی اشتراک‌گذاری تمام فایل‌ها و گالری نمایش می‌دهد.'
                : 'پس از افزودن به صفحه اصلی، سیستم‌عامل اندروید برنامه را در لیست اشتراک‌گذاری فایل‌ها ثبت می‌کند.'}
            </span>
          </div>
        </div>

        {/* Quick Install Action if installable */}
        {!isInstalled && isInstallable && (
          <button
            onClick={install}
            className="w-full py-3.5 px-4 rounded-2xl bg-gradient-to-r from-indigo-600 to-sky-600 hover:from-indigo-700 hover:to-sky-700 text-white font-bold text-sm flex items-center justify-center gap-2 shadow-md hover:shadow-lg transition-all active:scale-[0.99] cursor-pointer"
          >
            <span className="material-symbols-outlined text-xl">download_for_offline</span>
            <span>نصب یک‌کلیکه برنامه روی گوشی (PWA)</span>
          </button>
        )}

        {/* Step-by-Step Instructions */}
        <div className="space-y-3">
          <h4 className="text-xs font-black text-slate-700 tracking-wide">
            مراحل گام‌به‌گام نحوه استفاده:
          </h4>

          <div className="space-y-2.5">
            <div className="flex items-start gap-3 p-3 rounded-2xl bg-slate-50 border border-slate-200/70 text-xs">
              <span className="w-6 h-6 rounded-full bg-indigo-100 text-indigo-700 font-black flex items-center justify-center shrink-0 text-xs">
                ۱
              </span>
              <div className="text-slate-700 leading-relaxed">
                <strong className="text-slate-900 block font-bold mb-0.5">نصب وب‌اپلیکیشن (PWA):</strong>
                در مرورگر کروم یا سامسونگ روی منوی ۳ نقطه بزنید و گزینه{' '}
                <strong className="text-indigo-600 font-bold">«نصب برنامه»</strong> یا{' '}
                <strong className="text-indigo-600 font-bold">«افزودن به صفحه اصلی»</strong> را انتخاب کنید.
              </div>
            </div>

            <div className="flex items-start gap-3 p-3 rounded-2xl bg-slate-50 border border-slate-200/70 text-xs">
              <span className="w-6 h-6 rounded-full bg-indigo-100 text-indigo-700 font-black flex items-center justify-center shrink-0 text-xs">
                ۲
              </span>
              <div className="text-slate-700 leading-relaxed">
                <strong className="text-slate-900 block font-bold mb-0.5">انتخاب فایل از فایل‌منیجر یا گالری:</strong>
                وارد فایل‌های شخصی (My Files)، گالری یا هر نرم‌افزار دیگری در گوشی شوید و فایل‌های مورد نظرتان را انتخاب کنید.
              </div>
            </div>

            <div className="flex items-start gap-3 p-3 rounded-2xl bg-slate-50 border border-slate-200/70 text-xs">
              <span className="w-6 h-6 rounded-full bg-indigo-100 text-indigo-700 font-black flex items-center justify-center shrink-0 text-xs">
                ۳
              </span>
              <div className="text-slate-700 leading-relaxed">
                <strong className="text-slate-900 block font-bold mb-0.5">زدن دکمه «اشتراک‌گذاری / Share»:</strong>
                در لیست بازشده سیستم‌عامل، آیکون <strong className="text-teal-700 font-bold">«رابط اهورایی»</strong> را انتخاب کنید. فایل‌ها فوراً در اتاق فعال شما قرار گرفته و روی صفحه کامپیوتر یا سیستم‌های متصل ظاهر می‌شوند!
              </div>
            </div>
          </div>
        </div>

        {/* Platform compatibility notice */}
        <div className="p-3.5 bg-slate-100/80 rounded-2xl border border-slate-200/80 text-[11px] text-slate-600 leading-normal space-y-1">
          <div className="flex items-center gap-1.5 font-bold text-slate-800">
            <span className="material-symbols-outlined text-sm text-amber-500">info</span>
            <span>نکته مهم درباره سیستم‌عامل‌ها:</span>
          </div>
          <p>
            • <strong className="text-slate-800">اندروید:</strong> از نسخه ۸ به بعد در مرورگرهای Chrome، Edge و Samsung Internet به طور کامل و ۱۰۰٪ استاندارد توسط پروتکل W3C Web Share Target پشتیبانی می‌شود.
          </p>
          <p>
            • <strong className="text-slate-800">آیفون (iOS):</strong> اپل تا این لحظه اجازه دریافت مستقیم فایل از منوی Share را به وب‌اپلیکیشن‌ها نمی‌دهد و این محدودیت ساختاری سیستم‌عامل iOS است. اما کاربران آیفون می‌توانند فایل‌ها را مستقیماً از داخل صفحه برنامه با زدن دکمه «انتخاب فایل» آپلود نمایند.
          </p>
        </div>

        {/* Footer Close */}
        <button
          onClick={onClose}
          className="w-full py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs transition cursor-pointer"
        >
          متوجه شدم و بستن
        </button>
      </div>
    </div>
  );
};
