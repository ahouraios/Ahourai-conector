import React from 'react';

interface EmptyStateProps {
  onOpenQR: () => void;
}

export const EmptyState: React.FC<EmptyStateProps> = ({ onOpenQR }) => {
  return (
    <div className="flex flex-col items-center justify-center p-8 sm:p-14 text-center bg-white rounded-2xl border border-slate-200/90 shadow-2xs">
      <div className="w-16 h-16 rounded-2xl bg-gradient-to-tr from-sky-50 to-indigo-100 border border-indigo-200/60 text-indigo-600 flex items-center justify-center mb-4 shadow-inner">
        <span className="material-symbols-outlined text-3xl">cloud_sync</span>
      </div>
      <h3 className="text-base font-bold text-slate-900 mb-1.5">
        هیچ پیام یا فایلی در این اتاق وجود ندارد
      </h3>
      <p className="text-xs sm:text-sm text-slate-500 max-w-sm mb-6 leading-relaxed">
        برای اشتراک‌گذاری، متنی تایپ کنید، فایلی بکشید یا با اسکن بارکد، گوشی خود را متصل کنید.
      </p>
      <button
        onClick={onOpenQR}
        className="flex items-center gap-2 bg-gradient-to-r from-sky-600 to-indigo-600 hover:from-sky-700 hover:to-indigo-700 text-white text-xs font-bold px-4 py-2.5 rounded-xl transition-all shadow-xs hover:shadow active:scale-95 cursor-pointer"
      >
        <span className="material-symbols-outlined text-base">qr_code_scanner</span>
        <span>نمایش بارکد اتصال موبایل</span>
      </button>
    </div>
  );
};
