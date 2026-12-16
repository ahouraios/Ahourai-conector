import React from 'react';
import { Category } from '../types';
import { toPersianDigits } from '../utils/helpers';
import { CategoryTabsSkeleton } from './SkeletonLoader';

interface CategoryTabsProps {
  categories: Category[];
  selectedCategoryId: string | null;
  onSelectCategory: (id: string | null) => void;
  onOpenManager: () => void;
  totalCount: number;
  itemCounts: Record<string, number>;
  isLoading?: boolean;
}

export const CategoryTabs: React.FC<CategoryTabsProps> = ({
  categories,
  selectedCategoryId,
  onSelectCategory,
  onOpenManager,
  totalCount,
  itemCounts,
  isLoading = false,
}) => {
  if (isLoading && categories.length === 0) {
    return <CategoryTabsSkeleton />;
  }

  return (
    <div className="flex items-center justify-between gap-2 overflow-x-auto pb-1 scrollbar-none w-full max-w-full">
      <div className="flex items-center gap-1.5 min-w-max">
        {/* All Tab */}
        <button
          onClick={() => onSelectCategory(null)}
          className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-[11px] font-bold border transition-all cursor-pointer ${
            selectedCategoryId === null
              ? 'bg-indigo-600 text-white border-indigo-600 shadow-2xs'
              : 'bg-[var(--surface-card)] hover:bg-[var(--surface-hover)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] border-[var(--border-subtle)]'
          }`}
        >
          <span className="material-symbols-outlined text-[14px]">apps</span>
          <span>همه</span>
          <span
            className={`text-[10px] px-1.5 py-0.5 rounded-full font-mono tabular-nums ${
              selectedCategoryId === null
                ? 'bg-white/20 text-white'
                : 'bg-[var(--surface-subtle)] text-[var(--text-muted)] border border-[var(--border-inner)]'
            }`}
          >
            {toPersianDigits(totalCount)}
          </span>
        </button>

        {/* Dynamic Categories */}
        {categories.map((cat) => {
          const isSelected = selectedCategoryId === cat.id;
          const count = itemCounts[cat.id] || 0;

          let badgeColor = 'bg-sky-600 text-white border-sky-600';
          if (cat.color === 'blue' || cat.name.includes('کار')) {
            badgeColor = 'bg-blue-600 text-white border-blue-600';
          } else if (cat.color === 'emerald' || cat.name.includes('شخصی')) {
            badgeColor = 'bg-emerald-600 text-white border-emerald-600';
          } else if (cat.color === 'purple' || cat.name.includes('رسانه')) {
            badgeColor = 'bg-purple-600 text-white border-purple-600';
          } else if (cat.color === 'amber' || cat.name.includes('پیوند')) {
            badgeColor = 'bg-amber-600 text-white border-amber-600';
          } else if (cat.color === 'rose') {
            badgeColor = 'bg-rose-600 text-white border-rose-600';
          }

          return (
            <button
              key={cat.id}
              onClick={() => onSelectCategory(cat.id)}
              className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-[11px] font-bold border transition-all cursor-pointer ${
                isSelected
                  ? `${badgeColor} shadow-2xs`
                  : 'bg-[var(--surface-card)] hover:bg-[var(--surface-hover)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] border-[var(--border-subtle)]'
              }`}
            >
              <span>{cat.name}</span>
              {count > 0 && (
                <span
                  className={`text-[10px] px-1.5 py-0.5 rounded-full font-mono tabular-nums ${
                    isSelected
                      ? 'bg-white/20 text-white'
                      : 'bg-[var(--surface-subtle)] text-[var(--text-muted)] border border-[var(--border-inner)]'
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
        className="text-[11px] text-indigo-600 dark:text-indigo-300 hover:text-indigo-800 dark:hover:text-indigo-200 hover:bg-[var(--surface-hover)] px-2.5 py-1.5 rounded-xl flex items-center gap-1 font-bold shrink-0 cursor-pointer border border-[var(--border-subtle)] bg-[var(--surface-card)] transition-all"
        title="مدیریت دسته‌ها"
      >
        <span className="material-symbols-outlined text-[14px]">tune</span>
        <span className="hidden sm:inline">مدیریت</span>
      </button>
    </div>
  );
};
