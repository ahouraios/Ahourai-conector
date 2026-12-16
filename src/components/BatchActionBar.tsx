import React, { useState, useRef, useEffect } from 'react';
import { Category, SharedItem } from '../types';
import { toPersianDigits } from '../utils/helpers';

interface BatchActionBarProps {
  selectedIds: string[];
  totalItemsCount: number;
  items: SharedItem[];
  categories: Category[];
  onSelectAll: () => void;
  onClearSelection: () => void;
  onBatchDelete: () => void;
  onBatchChangeCategory: (categoryId: string | null) => void;
  isOperating?: boolean;
}

export const BatchActionBar: React.FC<BatchActionBarProps> = ({
  selectedIds,
  totalItemsCount,
  items,
  categories,
  onSelectAll,
  onClearSelection,
  onBatchDelete,
  onBatchChangeCategory,
  isOperating = false,
}) => {
  const [isCategoryMenuOpen, setIsCategoryMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setIsCategoryMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  if (selectedIds.length === 0) return null;

  const isAllSelected = selectedIds.length === totalItemsCount && totalItemsCount > 0;

  const selectedItems = items.filter((it) => selectedIds.includes(it.id));
  const fileItems = selectedItems.filter((it) => it.type === 'file' && it.fileUrl);

  const handleDownloadAllSelectedFiles = () => {
    fileItems.forEach((f, idx) => {
      setTimeout(() => {
        const a = document.createElement('a');
        a.href = f.fileUrl!;
        a.download = f.fileName || 'file';
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
      }, idx * 300);
    });
  };

  return (
    <div className="fixed bottom-5 left-1/2 -translate-x-1/2 z-40 w-[95%] max-w-2xl">
      <div className="bg-slate-900/95 backdrop-blur-md text-white rounded-2xl px-3.5 py-2.5 shadow-2xl border border-slate-700/90 flex items-center justify-between gap-2 sm:gap-3 flex-wrap sm:flex-nowrap">
        {/* Count & Select All */}
        <div className="flex items-center gap-2 shrink-0">
          <div className="w-7 h-7 rounded-xl bg-indigo-600 border border-indigo-400/40 flex items-center justify-center font-bold text-[11px] font-mono">
            {toPersianDigits(selectedIds.length)}
          </div>
          <div className="flex flex-col">
            <span className="text-[11px] font-bold text-white">
              {toPersianDigits(selectedIds.length)} مورد انتخاب شده
            </span>
            <button
              onClick={isAllSelected ? onClearSelection : onSelectAll}
              className="text-[10px] text-indigo-300 hover:text-white transition cursor-pointer text-right underline underline-offset-2"
            >
              {isAllSelected ? 'لغو انتخاب همه' : `انتخاب تمام موارد (${toPersianDigits(totalItemsCount)})`}
            </button>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center gap-1.5 flex-wrap sm:flex-nowrap relative">
          {/* Change Category Dropdown Button */}
          <div className="relative" ref={menuRef}>
            <button
              type="button"
              onClick={() => setIsCategoryMenuOpen(!isCategoryMenuOpen)}
              disabled={isOperating}
              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-[11px] font-bold text-slate-100 border border-slate-700 transition cursor-pointer active:scale-95 disabled:opacity-50"
            >
              <span className="material-symbols-outlined text-[14px] text-indigo-400">folder</span>
              <span>تغییر دسته‌بندی</span>
              <span className="material-symbols-outlined text-[13px]">expand_more</span>
            </button>

            {isCategoryMenuOpen && (
              <div className="absolute bottom-full mb-2 right-0 bg-[var(--surface-card)] text-[var(--text-primary)] rounded-2xl p-1.5 shadow-2xl border border-[var(--border-subtle)] w-48 flex flex-col gap-1 z-50">
                <div className="text-[10px] font-bold text-[var(--text-muted)] px-2 py-1 border-b border-[var(--border-inner)]">
                  انتقال به دسته‌بندی:
                </div>
                <button
                  type="button"
                  onClick={() => {
                    onBatchChangeCategory(null);
                    setIsCategoryMenuOpen(false);
                  }}
                  className="flex items-center gap-2 px-2.5 py-1.5 rounded-xl text-[11px] font-semibold hover:bg-[var(--surface-hover)] text-right w-full cursor-pointer transition text-[var(--text-secondary)]"
                >
                  <span className="material-symbols-outlined text-[14px] text-[var(--text-muted)]">label_off</span>
                  <span>بدون دسته‌بندی</span>
                </button>
                {categories.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => {
                      onBatchChangeCategory(c.id);
                      setIsCategoryMenuOpen(false);
                    }}
                    className="flex items-center gap-2 px-2.5 py-1.5 rounded-xl text-[11px] font-semibold hover:bg-indigo-50 dark:hover:bg-indigo-950/60 hover:text-indigo-700 dark:hover:text-indigo-200 text-right w-full cursor-pointer transition text-[var(--text-primary)]"
                  >
                    <span className="w-2 h-2 rounded-full bg-indigo-500 shrink-0" />
                    <span className="truncate">{c.name}</span>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Download Files */}
          {fileItems.length > 0 && (
            <button
              type="button"
              onClick={handleDownloadAllSelectedFiles}
              disabled={isOperating}
              className="flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-[11px] font-bold text-slate-100 border border-slate-700 transition cursor-pointer active:scale-95"
              title={`دریافت ${toPersianDigits(fileItems.length)} فایل انتخاب شده`}
            >
              <span className="material-symbols-outlined text-[14px] text-teal-400">download</span>
              <span className="hidden sm:inline">دانلود فایل‌ها</span>
              <span className="text-[10px] font-mono text-teal-300">({toPersianDigits(fileItems.length)})</span>
            </button>
          )}

          {/* Batch Delete */}
          <button
            type="button"
            onClick={onBatchDelete}
            disabled={isOperating}
            className="flex items-center gap-1 px-3 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-[11px] font-bold border border-rose-500/60 transition cursor-pointer active:scale-95 disabled:opacity-50"
          >
            <span className="material-symbols-outlined text-[14px]">delete</span>
            <span>حذف موارد</span>
          </button>

          {/* Clear Selection */}
          <button
            type="button"
            onClick={onClearSelection}
            className="p-1.5 rounded-xl border border-slate-700 text-slate-300 hover:text-white hover:bg-slate-800 transition cursor-pointer"
            title="انصراف و بستن نوار عملیات"
          >
            <span className="material-symbols-outlined text-[15px]">close</span>
          </button>
        </div>
      </div>
    </div>
  );
};
