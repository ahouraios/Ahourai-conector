import React from 'react';
import { Category } from '../types';
import { toPersianDigits } from '../utils/helpers';

interface CategoryTabsProps {
  categories: Category[];
  selectedCategoryId: string | null;
  onSelectCategory: (id: string | null) => void;
  onOpenManager: () => void;
  totalCount: number;
  itemCounts: Record<string, number>;
}

export const CategoryTabs: React.FC<CategoryTabsProps> = ({
  categories,
  selectedCategoryId,
  onSelectCategory,
  onOpenManager,
  totalCount,
  itemCounts,
}) => {
  return (
    <div className="flex items-center justify-between gap-2 overflow-x-auto pb-1 scrollbar-none w-full max-w-full">
      <div className="flex items-center gap-1.5 min-w-max">
        {/* All Tab */}
        <button
          onClick={() => onSelectCategory(null)}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
            selectedCategoryId === null
              ? 'bg-indigo-600 text-white shadow-xs'
              : 'bg-white hover:bg-slate-100 text-slate-600 border border-slate-200'
          }`}
        >
          <span className="material-symbols-outlined text-sm">apps</span>
          <span>همه</span>
          <span
            className={`text-[10px] px-1.5 py-0.2 rounded-full font-mono tabular-nums ${
              selectedCategoryId === null
                ? 'bg-white/20 text-white'
                : 'bg-slate-100 text-slate-600'
            }`}
          >
            {toPersianDigits(totalCount)}
          </span>
        </button>

        {/* Dynamic Categories */}
        {categories.map((cat) => {
          const isSelected = selectedCategoryId === cat.id;
          const count = itemCounts[cat.id] || 0;

          let badgeColor = 'bg-sky-600 text-white';
          if (cat.color === 'blue' || cat.name.includes('کار')) {
            badgeColor = 'bg-blue-600 text-white';
          } else if (cat.color === 'emerald' || cat.name.includes('شخصی')) {
            badgeColor = 'bg-emerald-600 text-white';
          } else if (cat.color === 'purple' || cat.name.includes('رسانه')) {
            badgeColor = 'bg-purple-600 text-white';
          } else if (cat.color === 'amber' || cat.name.includes('پیوند')) {
            badgeColor = 'bg-amber-600 text-white';
          } else if (cat.color === 'rose') {
            badgeColor = 'bg-rose-600 text-white';
          }

          return (
            <button
              key={cat.id}
              onClick={() => onSelectCategory(cat.id)}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                isSelected
                  ? `${badgeColor} shadow-xs`
                  : 'bg-white hover:bg-slate-100 text-slate-600 border border-slate-200'
              }`}
            >
              <span>{cat.name}</span>
              {count > 0 && (
                <span
                  className={`text-[10px] px-1.5 py-0.2 rounded-full font-mono tabular-nums ${
                    isSelected
                      ? 'bg-white/20 text-white'
                      : 'bg-slate-100 text-slate-600'
                  }`}
                >
                  {toPersianDigits(count)}
                </span>
              )}
            </button>
          );
        })}
      </div>

      <button
        onClick={onOpenManager}
        className="text-xs text-indigo-600 hover:text-indigo-800 hover:bg-indigo-50 px-2.5 py-1.5 rounded-xl flex items-center gap-1 font-bold shrink-0 cursor-pointer border border-indigo-200/60 bg-white transition-all shadow-2xs"
        title="مدیریت دسته‌ها"
      >
        <span className="material-symbols-outlined text-sm">tune</span>
        <span className="hidden sm:inline">مدیریت</span>
      </button>
    </div>
  );
};
