import React from 'react';
import { Category, SharedItem } from '../types';
import { toPersianDigits } from '../utils/helpers';
import { SideNavCategoriesSkeleton } from './SkeletonLoader';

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
  isLoading?: boolean;
  isExporting?: boolean;
  onExportRoom?: () => void;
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
  isLoading = false,
  isExporting = false,
  onExportRoom,
  isMobileOpen = false,
  onCloseMobile,
}) => {
  const renderNavBody = (isMobile = false) => (
    <>
      <div>
        {/* Upload File CTA Button */}
        <div className="mb-3.5">
          <button
            onClick={() => {
              onTriggerFileUpload();
              if (isMobile && onCloseMobile) onCloseMobile();
            }}
            className="w-full py-2 px-3 bg-gradient-to-r from-sky-600 via-indigo-600 to-indigo-700 hover:from-sky-700 hover:to-indigo-800 text-white rounded-xl border border-indigo-700/40 font-bold text-xs flex items-center justify-center gap-2 transition-all shadow-2xs active:scale-[0.98] cursor-pointer"
          >
            <span className="material-symbols-outlined text-[16px]">cloud_upload</span>
            <span>انتخاب و آپلود فایل</span>
          </button>
        </div>

        {/* Categories Section Heading */}
        <div className="flex items-center justify-between px-1.5 py-1 mb-2">
          <span className="text-[11px] font-bold text-[var(--text-muted)] tracking-wide">
            دسته‌بندی‌ها
          </span>
          <button
            onClick={() => {
              onOpenManager();
              if (isMobile && onCloseMobile) onCloseMobile();
            }}
            className="text-[11px] text-indigo-600 dark:text-indigo-300 hover:text-indigo-800 dark:hover:text-indigo-200 font-bold flex items-center gap-1 px-2 py-0.5 rounded-lg border border-[var(--border-inner)] bg-[var(--surface-subtle)] hover:bg-[var(--surface-hover)] transition cursor-pointer"
            title="مدیریت یا ایجاد دسته‌بندی‌ها"
          >
            <span className="material-symbols-outlined text-[13px]">tune</span>
            <span>مدیریت</span>
          </button>
        </div>

        {/* Categories Navigation */}
        {isLoading && categories.length === 0 ? (
          <SideNavCategoriesSkeleton />
        ) : (
          <div className="space-y-1.5 overflow-y-auto max-h-[calc(100vh-330px)] pl-0.5 scrollbar-none">
            {/* All Items */}
            <button
              onClick={() => {
                onSelectCategory(null);
                if (isMobile && onCloseMobile) onCloseMobile();
              }}
              className={`w-full flex items-center justify-between px-2.5 py-1.5 text-[11px] sm:text-xs font-bold rounded-xl border transition-all cursor-pointer ${
                selectedCategoryId === null
                  ? 'text-indigo-900 dark:text-indigo-100 bg-indigo-50/90 dark:bg-indigo-950/70 border-indigo-200 dark:border-indigo-700/80 font-extrabold'
                  : 'text-[var(--text-secondary)] bg-[var(--surface-subtle)]/50 border-[var(--border-inner)] hover:bg-[var(--surface-hover)] hover:text-[var(--text-primary)]'
              }`}
            >
              <div className="flex items-center gap-2">
                <span
                  className={`material-symbols-outlined text-[15px] ${
                    selectedCategoryId === null
                      ? 'text-indigo-600 dark:text-indigo-300'
                      : 'text-[var(--text-muted)]'
                  }`}
                >
                  apps
                </span>
                <span>همه موارد</span>
              </div>
              <span
                className={`text-[10px] px-1.5 py-0.5 rounded-full font-mono tabular-nums border ${
                  selectedCategoryId === null
                    ? 'bg-indigo-100 dark:bg-indigo-900/80 text-indigo-800 dark:text-indigo-100 border-indigo-200/80 dark:border-indigo-700 font-bold'
                    : 'bg-[var(--surface-card)] text-[var(--text-muted)] border-[var(--border-inner)]'
                }`}
              >
                {toPersianDigits(items.length)}
              </span>
            </button>

            {/* Dynamic Categories */}
            {categories.map((cat) => {
              const count = items.filter((it) => it.categoryId === cat.id).length;
              const isSelected = selectedCategoryId === cat.id;

              let iconName = 'folder';
              let activeColor =
                'text-sky-900 dark:text-sky-100 bg-sky-50/90 dark:bg-sky-950/70 border-sky-200 dark:border-sky-700/80';
              let iconColor = 'text-sky-600 dark:text-sky-400';

              if (cat.color === 'blue' || cat.name.includes('کار')) {
                iconName = 'work';
                activeColor =
                  'text-blue-900 dark:text-blue-100 bg-blue-50/90 dark:bg-blue-950/70 border-blue-200 dark:border-blue-700/80';
                iconColor = 'text-blue-600 dark:text-blue-400';
              } else if (cat.color === 'emerald' || cat.name.includes('شخصی')) {
                iconName = 'person';
                activeColor =
                  'text-emerald-900 dark:text-emerald-100 bg-emerald-50/90 dark:bg-emerald-950/70 border-emerald-200 dark:border-emerald-700/80';
                iconColor = 'text-emerald-600 dark:text-emerald-400';
              } else if (cat.color === 'purple' || cat.name.includes('رسانه')) {
                iconName = 'image';
                activeColor =
                  'text-purple-900 dark:text-purple-100 bg-purple-50/90 dark:bg-purple-950/70 border-purple-200 dark:border-purple-700/80';
                iconColor = 'text-purple-600 dark:text-purple-400';
              } else if (cat.color === 'amber' || cat.name.includes('پیوند')) {
                iconName = 'link';
                activeColor =
                  'text-amber-900 dark:text-amber-100 bg-amber-50/90 dark:bg-amber-950/70 border-amber-200 dark:border-amber-700/80';
                iconColor = 'text-amber-600 dark:text-amber-400';
              } else if (cat.color === 'rose') {
                iconName = 'label';
                activeColor =
                  'text-rose-900 dark:text-rose-100 bg-rose-50/90 dark:bg-rose-950/70 border-rose-200 dark:border-rose-700/80';
                iconColor = 'text-rose-600 dark:text-rose-400';
              }

              return (
                <button
                  key={cat.id}
                  onClick={() => {
                    onSelectCategory(cat.id);
                    if (isMobile && onCloseMobile) onCloseMobile();
                  }}
                  className={`w-full flex items-center justify-between px-2.5 py-1.5 text-[11px] sm:text-xs font-bold rounded-xl border transition-all cursor-pointer ${
                    isSelected
                      ? `${activeColor} font-extrabold`
                      : 'text-[var(--text-secondary)] bg-[var(--surface-subtle)]/50 border-[var(--border-inner)] hover:bg-[var(--surface-hover)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  <div className="flex items-center gap-2 truncate">
                    <span className={`material-symbols-outlined text-[15px] ${iconColor}`}>
                      {iconName}
                    </span>
                    <span className="truncate">{cat.name}</span>
                  </div>
                  {count > 0 && (
                    <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-[var(--surface-card)] text-[var(--text-secondary)] border border-[var(--border-inner)] font-mono tabular-nums">
                      {toPersianDigits(count)}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Footer Navigation inside Sidebar */}
      <div className="border-t border-[var(--border-inner)] pt-3 space-y-1.5 mt-4 lg:mt-auto">
        <button
          onClick={() => {
            onOpenRoomSelector();
            if (isMobile && onCloseMobile) onCloseMobile();
          }}
          className="w-full flex items-center justify-between px-2.5 py-1.5 text-[11px] font-semibold rounded-xl border border-[var(--border-inner)] bg-[var(--surface-subtle)]/60 text-[var(--text-secondary)] hover:bg-[var(--surface-hover)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
        >
          <div className="flex items-center gap-2">
            <span className="material-symbols-outlined text-[15px] text-indigo-500 dark:text-indigo-400">
              meeting_room
            </span>
            <span>شناسه اتاق فعال</span>
          </div>
          <span className="text-[11px] font-mono font-bold text-indigo-600 dark:text-indigo-300">
            #{toPersianDigits(roomId)}
          </span>
        </button>

        <button
          onClick={() => {
            onOpenRoomLock();
            if (isMobile && onCloseMobile) onCloseMobile();
          }}
          className={`w-full flex items-center justify-between px-2.5 py-1.5 text-[11px] font-semibold rounded-xl border transition-all cursor-pointer ${
            isLocked
              ? 'bg-amber-50 dark:bg-amber-950/50 text-amber-900 dark:text-amber-200 border-amber-200 dark:border-amber-700/80'
              : 'bg-[var(--surface-subtle)]/60 text-[var(--text-secondary)] border-[var(--border-inner)] hover:bg-[var(--surface-hover)] hover:text-[var(--text-primary)]'
          }`}
        >
          <div className="flex items-center gap-2">
            <span
              className={`material-symbols-outlined text-[15px] ${
                isLocked ? 'text-amber-600 dark:text-amber-400' : 'text-[var(--text-muted)]'
              }`}
            >
              {isLocked ? 'lock' : 'lock_open'}
            </span>
            <span>{isLocked ? 'قفل اتاق فعال است' : 'تنظیم رمز عبور'}</span>
          </div>
          <span
            className={`text-[10px] px-2 py-0.5 rounded-full font-bold border ${
              isLocked
                ? 'bg-amber-200/80 dark:bg-amber-900/70 text-amber-900 dark:text-amber-100 border-amber-300 dark:border-amber-700'
                : 'bg-[var(--surface-card)] text-[var(--text-muted)] border-[var(--border-inner)]'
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
            className={`w-full flex items-center justify-between px-2.5 py-1.5 text-[11px] font-semibold rounded-xl border transition-all cursor-pointer ${
              isExporting
                ? 'bg-[var(--surface-subtle)] text-[var(--text-muted)] border-[var(--border-inner)]'
                : 'text-[var(--text-primary)] bg-[var(--surface-subtle)]/80 hover:bg-indigo-50/70 dark:hover:bg-indigo-950/50 hover:text-indigo-700 dark:hover:text-indigo-200 border-[var(--border-inner)]'
            }`}
            title="دانلود بسته کامل ZIP حاوی تمام فایل‌ها و یادداشت‌های این اتاق"
          >
            <div className="flex items-center gap-2">
              <span
                className={`material-symbols-outlined text-[15px] ${
                  isExporting ? 'animate-spin text-indigo-500' : 'text-indigo-600 dark:text-indigo-400'
                }`}
              >
                {isExporting ? 'sync' : 'folder_zip'}
              </span>
              <span>{isExporting ? 'در حال ایجاد فایل...' : 'خروجی کلی (ZIP)'}</span>
            </div>
            <span className="text-[10px] px-2 py-0.5 rounded-full font-bold bg-indigo-100/80 dark:bg-indigo-900/70 text-indigo-800 dark:text-indigo-200 border border-indigo-200/70 dark:border-indigo-700/70">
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
          className="fixed inset-0 z-50 lg:hidden bg-slate-950/60 backdrop-blur-xs flex justify-start"
          onClick={onCloseMobile}
        >
          <aside
            className="w-72 max-w-[85vw] bg-[var(--surface-card)] text-[var(--text-primary)] h-full shadow-2xl p-4 flex flex-col justify-between overflow-y-auto border-l border-[var(--border-subtle)]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex flex-col flex-1 justify-between">
              <div>
                <div className="flex items-center justify-between pb-3 mb-3 border-b border-[var(--border-inner)]">
                  <div className="flex items-center gap-2">
                    <span className="material-symbols-outlined text-indigo-600 dark:text-indigo-400 text-[17px]">
                      view_sidebar
                    </span>
                    <span className="font-bold text-xs text-[var(--text-primary)]">
                      منوی اتاق و دسته‌ها
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={onCloseMobile}
                    className="p-1 rounded-xl border border-[var(--border-inner)] bg-[var(--surface-subtle)] text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-hover)] transition cursor-pointer"
                  >
                    <span className="material-symbols-outlined text-[16px]">close</span>
                  </button>
                </div>
                {renderNavBody(true)}
              </div>
            </div>
          </aside>
        </div>
      )}

      {/* Desktop Persistent Sidebar */}
      <aside className="hidden lg:flex flex-col w-64 xl:w-68 bg-[var(--surface-card)] text-[var(--text-primary)] border border-[var(--border-subtle)] h-[calc(100vh-80px)] sticky top-18 shrink-0 py-3.5 px-3 justify-between rounded-2xl shadow-2xs">
        {renderNavBody(false)}
      </aside>
    </>
  );
};
