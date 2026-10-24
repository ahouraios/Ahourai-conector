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

  // Selected files count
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
    <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-40 w-[95%] max-w-2xl animate-in slide-in-from-bottom-5 duration-200">
      <div className="bg-slate-900/95 backdrop-blur-md text-white rounded-2xl px-4 py-3 shadow-2xl border border-slate-700/80 flex items-center justify-between gap-2.5 sm:gap-4 flex-wrap sm:flex-nowrap">
        {/* Count & Select All */}
        <div className="flex items-center gap-2 shrink-0">
          <div className="w-8 h-8 rounded-xl bg-indigo-600 flex items-center justify-center font-bold text-xs font-mono shadow-xs">
            {toPersianDigits(selectedIds.length)}
          </div>
          <div className="flex flex-col">
            <span className="text-xs font-bold text-white">
              {toPersianDigits(selectedIds.length)} مورد انتخاب شده
            </span>
            <button
              onClick={isAllSelected ? onClearSelection : onSelectAll}
              className="text-[11px] text-indigo-300 hover:text-white transition cursor-pointer text-right underline underline-offset-2"
            >
              {isAllSelected ? 'لغو انتخاب همه' : `انتخاب تمام موارد (${toPersianDigits(totalItemsCount)})`}
            </button>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center gap-2 flex-wrap sm:flex-nowrap relative">
          {/* Change Category Dropdown Button */}
          <div className="relative" ref={menuRef}>
            <button
              type="button"
              onClick={() => setIsCategoryMenuOpen(!isCategoryMenuOpen)}
              disabled={isOperating}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-200 border border-slate-700 transition cursor-pointer active:scale-95 disabled:opacity-50"
            >
              <span className="material-symbols-outlined text-sm text-indigo-400">folder</span>
              <span>تغییر دسته‌بندی</span>
              <span className="material-symbols-outlined text-xs">expand_more</span>
            </button>

            {isCategoryMenuOpen && (
              <div className="absolute bottom-full mb-2 right-0 bg-white text-slate-800 rounded-2xl p-2 shadow-2xl border border-slate-200 w-52 flex flex-col gap-1 z-50 animate-in fade-in zoom-in-95 duration-150">
                <div className="text-[11px] font-bold text-slate-400 px-2.5 py-1">
                  انتقال به دسته‌بندی:
                </div>
                <button
                  type="button"
                  onClick={() => {
                    onBatchChangeCategory(null);
                    setIsCategoryMenuOpen(false);
                  }}
                  className="flex items-center gap-2 px-2.5 py-1.5 rounded-xl text-xs font-semibold hover:bg-slate-100 text-right w-full cursor-pointer transition text-slate-600"
                >
                  <span className="material-symbols-outlined text-sm text-slate-400">label_off</span>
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
                    className="flex items-center gap-2 px-2.5 py-1.5 rounded-xl text-xs font-semibold hover:bg-indigo-50 hover:text-indigo-700 text-right w-full cursor-pointer transition text-slate-700"
                  >
                    <span className="w-2.5 h-2.5 rounded-full bg-indigo-500 shrink-0" />
                    <span className="truncate">{c.name}</span>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Download Files (if any file selected) */}
          {fileItems.length > 0 && (
            <button
              type="button"
              onClick={handleDownloadAllSelectedFiles}
              disabled={isOperating}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-200 border border-slate-700 transition cursor-pointer active:scale-95"
              title={`دریافت ${toPersianDigits(fileItems.length)} فایل انتخاب شده`}
            >
              <span className="material-symbols-outlined text-sm text-teal-400">download</span>
              <span className="hidden sm:inline">دانلود فایل‌ها</span>
              <span className="text-[10px] font-mono text-teal-300">({toPersianDigits(fileItems.length)})</span>
            </button>
          )}

          {/* Batch Delete */}
          <button
            type="button"
            onClick={onBatchDelete}
            disabled={isOperating}
            className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold transition shadow-xs cursor-pointer active:scale-95 disabled:opacity-50"
          >
            <span className="material-symbols-outlined text-sm">delete</span>
            <span>حذف موارد</span>
          </button>

          {/* Clear / Dismiss Selection */}
          <button
            type="button"
            onClick={onClearSelection}
            className="p-1.5 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition cursor-pointer"
            title="انصراف و بستن نوار عملیات"
          >
            <span className="material-symbols-outlined text-base">close</span>
          </button>
        </div>
      </div>
    </div>
  );
};
