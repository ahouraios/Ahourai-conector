import React from 'react';
import { Category, SharedItem } from '../types';
import { toPersianDigits } from '../utils/helpers';

interface SideNavProps {
  categories: Category[];
  selectedCategoryId: string | null;
  onSelectCategory: (id: string | null) => void;
  onOpenManager: () => void;
  onTriggerFileUpload: () => void;
  onOpenRoomSelector: () => void;
  onOpenRoomLock: () => void;
  isLocked: boolean;
  roomId: string;
  items: SharedItem[];
  isExporting?: boolean;
  onExportRoom?: () => void;
  onOpenShareTarget?: () => void;
  isMobileOpen?: boolean;
  onCloseMobile?: () => void;
}

export const SideNav: React.FC<SideNavProps> = ({
  categories,
  selectedCategoryId,
  onSelectCategory,
  onOpenManager,
  onTriggerFileUpload,
  onOpenRoomSelector,
  onOpenRoomLock,
  isLocked,
  roomId,
  items,
  isExporting = false,
  onExportRoom,
  onOpenShareTarget,
  isMobileOpen = false,
  onCloseMobile,
}) => {
  const renderNavBody = (isMobile = false) => (
    <>
      <div>
        {/* Upload File CTA Button */}
        <div className="mb-4">
          <button
            onClick={() => {
              onTriggerFileUpload();
              if (isMobile && onCloseMobile) onCloseMobile();
            }}
            className="w-full py-2.5 px-3 bg-gradient-to-r from-sky-600 via-indigo-600 to-indigo-700 hover:from-sky-700 hover:to-indigo-800 text-white rounded-xl font-bold text-xs sm:text-sm flex items-center justify-center gap-2 transition-all shadow-sm hover:shadow active:scale-[0.98] cursor-pointer"
          >
            <span className="material-symbols-outlined text-lg">cloud_upload</span>
            <span>انتخاب و آپلود فایل</span>
          </button>
        </div>

        {/* Categories Section Heading */}
        <div className="flex items-center justify-between px-2 py-1 mb-2">
          <span className="text-xs font-bold text-slate-500 tracking-wider">
            دسته‌بندی‌ها
          </span>
          <button
            onClick={() => {
              onOpenManager();
              if (isMobile && onCloseMobile) onCloseMobile();
            }}
            className="text-xs text-indigo-600 hover:text-indigo-800 font-bold flex items-center gap-1 transition cursor-pointer"
            title="مدیریت یا ایجاد دسته‌بندی‌ها"
          >
            <span className="material-symbols-outlined text-sm">tune</span>
            <span>مدیریت</span>
          </button>
        </div>

        {/* Categories Navigation */}
        <div className="space-y-1 overflow-y-auto max-h-[calc(100vh-340px)] pr-1 scrollbar-none">
          {/* All Items */}
          <button
            onClick={() => {
              onSelectCategory(null);
              if (isMobile && onCloseMobile) onCloseMobile();
            }}
            className={`w-full flex items-center justify-between px-3 py-2 text-xs font-bold rounded-xl transition-all cursor-pointer ${
              selectedCategoryId === null
                ? 'text-indigo-900 bg-indigo-50/80 border border-indigo-200/80 shadow-2xs font-extrabold'
                : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
            }`}
          >
            <div className="flex items-center gap-2">
              <span className={`material-symbols-outlined text-base ${
                selectedCategoryId === null ? 'text-indigo-600' : 'text-slate-400'
              }`}>
                apps
              </span>
              <span>همه موارد</span>
            </div>
            <span className={`text-[11px] px-2 py-0.5 rounded-full font-mono tabular-nums ${
              selectedCategoryId === null ? 'bg-indigo-200/60 text-indigo-800 font-bold' : 'bg-slate-100 text-slate-500'
            }`}>
              {toPersianDigits(items.length)}
            </span>
          </button>

          {/* Dynamic Categories */}
          {categories.map((cat) => {
            const count = items.filter((it) => it.categoryId === cat.id).length;
            const isSelected = selectedCategoryId === cat.id;

            let iconName = 'folder';
            let activeColor = 'text-sky-900 bg-sky-50 border-sky-200';
            let iconColor = 'text-sky-500';

            if (cat.color === 'blue' || cat.name.includes('کار')) {
              iconName = 'work';
              activeColor = 'text-blue-900 bg-blue-50 border-blue-200';
              iconColor = 'text-blue-500';
            } else if (cat.color === 'emerald' || cat.name.includes('شخصی')) {
              iconName = 'person';
              activeColor = 'text-emerald-900 bg-emerald-50 border-emerald-200';
              iconColor = 'text-emerald-500';
            } else if (cat.color === 'purple' || cat.name.includes('رسانه')) {
              iconName = 'image';
              activeColor = 'text-purple-900 bg-purple-50 border-purple-200';
              iconColor = 'text-purple-500';
            } else if (cat.color === 'amber' || cat.name.includes('پیوند')) {
              iconName = 'link';
              activeColor = 'text-amber-900 bg-amber-50 border-amber-200';
              iconColor = 'text-amber-500';
            } else if (cat.color === 'rose') {
              iconName = 'label';
              activeColor = 'text-rose-900 bg-rose-50 border-rose-200';
              iconColor = 'text-rose-500';
            }

            return (
              <button
                key={cat.id}
                onClick={() => {
                  onSelectCategory(cat.id);
                  if (isMobile && onCloseMobile) onCloseMobile();
                }}
                className={`w-full flex items-center justify-between px-3 py-2 text-xs font-bold rounded-xl transition-all cursor-pointer ${
                  isSelected
                    ? `${activeColor} border shadow-2xs font-extrabold`
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                <div className="flex items-center gap-2 truncate">
                  <span className={`material-symbols-outlined text-base ${isSelected ? '' : iconColor}`}>
                    {iconName}
                  </span>
                  <span className="truncate">{cat.name}</span>
                </div>
                {count > 0 && (
                  <span className="text-[11px] px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 font-mono tabular-nums">
                    {toPersianDigits(count)}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Footer Navigation inside Sidebar */}
      <div className="border-t border-slate-200/80 pt-3 space-y-1.5 mt-auto">
        <button
          onClick={() => {
            onOpenRoomSelector();
            if (isMobile && onCloseMobile) onCloseMobile();
          }}
          className="w-full flex items-center justify-between px-2.5 py-1.5 text-xs font-semibold rounded-xl text-slate-600 hover:bg-slate-100 hover:text-slate-900 transition-colors cursor-pointer"
        >
          <div className="flex items-center gap-2">
            <span className="material-symbols-outlined text-base text-indigo-500">meeting_room</span>
            <span>شناسه اتاق فعال</span>
          </div>
          <span className="text-xs font-mono font-bold text-indigo-600">
            #{toPersianDigits(roomId)}
          </span>
        </button>

        <button
          onClick={() => {
            onOpenRoomLock();
            if (isMobile && onCloseMobile) onCloseMobile();
          }}
          className={`w-full flex items-center justify-between px-2.5 py-1.5 text-xs font-semibold rounded-xl transition-all cursor-pointer ${
            isLocked
              ? 'bg-amber-50 text-amber-900 border border-amber-200'
              : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
          }`}
        >
          <div className="flex items-center gap-2">
            <span
              className={`material-symbols-outlined text-base ${
                isLocked ? 'text-amber-600' : 'text-slate-400'
              }`}
            >
              {isLocked ? 'lock' : 'lock_open'}
            </span>
            <span>{isLocked ? 'قفل اتاق فعال است' : 'تنظیم رمز عبور'}</span>
          </div>
          <span
            className={`text-[10px] px-2 py-0.5 rounded-full font-bold ${
              isLocked
                ? 'bg-amber-200/80 text-amber-900'
                : 'bg-slate-100 text-slate-600'
            }`}
          >
            {isLocked ? 'محافظت‌شده' : 'عمومی'}
          </span>
        </button>

        {onExportRoom && (
          <button
            onClick={() => {
              onExportRoom();
              if (isMobile && onCloseMobile) onCloseMobile();
            }}
            disabled={isExporting}
            className={`w-full flex items-center justify-between px-2.5 py-1.5 text-xs font-semibold rounded-xl transition-all cursor-pointer ${
              isExporting
                ? 'bg-slate-100 text-slate-400 border border-slate-200'
                : 'text-slate-700 bg-slate-50 hover:bg-indigo-50/70 hover:text-indigo-700 border border-slate-200/80'
            }`}
            title="دانلود بسته کامل ZIP حاوی تمام فایل‌ها و یادداشت‌های این اتاق"
          >
            <div className="flex items-center gap-2">
              <span
                className={`material-symbols-outlined text-base ${
                  isExporting ? 'animate-spin text-indigo-500' : 'text-indigo-600'
                }`}
              >
                {isExporting ? 'sync' : 'folder_zip'}
              </span>
              <span>{isExporting ? 'در حال ایجاد فایل...' : 'خروجی کلی (ZIP)'}</span>
            </div>
            <span className="text-[10px] px-2 py-0.5 rounded-full font-bold bg-indigo-100/70 text-indigo-800">
              دانلود
            </span>
          </button>
        )}
      </div>
    </>
  );

  return (
    <>
      {/* Mobile Drawer Overlay */}
      {isMobileOpen && (
        <div
          className="fixed inset-0 z-50 lg:hidden bg-slate-900/60 backdrop-blur-xs flex justify-start animate-in fade-in duration-150"
          onClick={onCloseMobile}
        >
          <aside
            className="w-72 max-w-[85vw] bg-white dark:bg-slate-900 h-full shadow-2xl p-4 flex flex-col justify-between overflow-y-auto animate-in slide-in-from-right duration-200 border-l border-slate-200 dark:border-slate-800"
            onClick={(e) => e.stopPropagation()}
          >
            <div>
              <div className="flex items-center justify-between pb-3 mb-3 border-b border-slate-200 dark:border-slate-800">
                <div className="flex items-center gap-2">
                  <span className="material-symbols-outlined text-indigo-600 text-lg">view_sidebar</span>
                  <span className="font-bold text-xs sm:text-sm text-slate-800 dark:text-white">
                    منوی اتاق و دسته‌ها
                  </span>
                </div>
                <button
                  type="button"
                  onClick={onCloseMobile}
                  className="p-1 rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition cursor-pointer"
                >
                  <span className="material-symbols-outlined text-lg">close</span>
                </button>
              </div>
              {renderNavBody(true)}
            </div>
          </aside>
        </div>
      )}

      {/* Desktop Persistent Sidebar */}
      <aside className="hidden lg:flex flex-col w-64 xl:w-72 bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 h-[calc(100vh-84px)] sticky top-20 shrink-0 py-4 px-3.5 justify-between rounded-2xl shadow-2xs">
        {renderNavBody(false)}
      </aside>
    </>
  );
};
