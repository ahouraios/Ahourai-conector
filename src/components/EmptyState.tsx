import React from 'react';

interface EmptyStateProps {
  onOpenQR: () => void;
}

export const EmptyState: React.FC<EmptyStateProps> = ({ onOpenQR }) => {
  return (
    <div className="flex flex-col items-center justify-center p-7 sm:p-12 text-center bg-[var(--surface-card)] rounded-2xl border border-[var(--border-subtle)] shadow-2xs">
      <div className="w-14 h-14 rounded-2xl bg-sky-50 dark:bg-indigo-950/60 border border-indigo-200/80 dark:border-indigo-700/70 text-indigo-600 dark:text-indigo-300 flex items-center justify-center mb-3.5">
        <span className="material-symbols-outlined text-2xl">cloud_sync</span>
      </div>
      <h3 className="text-xs sm:text-sm font-bold text-[var(--text-primary)] mb-1">
        هیچ پیام یا فایلی در این اتاق وجود ندارد
      </h3>
      <p className="text-[11px] sm:text-xs text-[var(--text-muted)] max-w-sm mb-5 leading-relaxed">
        برای اشتراک‌گذاری، متنی تایپ کنید، فایلی بکشید یا با اسکن بارکد، گوشی خود را متصل کنید.
      </p>
      <button
        onClick={onOpenQR}
        className="flex items-center gap-2 bg-gradient-to-r from-sky-600 to-indigo-600 hover:from-sky-700 hover:to-indigo-700 text-white text-[11px] sm:text-xs font-bold px-4 py-2 rounded-xl border border-indigo-700/40 transition-all shadow-2xs active:scale-95 cursor-pointer"
      >
        <span className="material-symbols-outlined text-[16px]">qr_code_scanner</span>
        <span>نمایش بارکد اتصال موبایل</span>
      </button>
    </div>
  );
};
