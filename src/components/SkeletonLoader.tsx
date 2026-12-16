import React, { useEffect, useState } from 'react';

interface FeedSkeletonProps {
  count?: number;
}

export const FeedSkeleton: React.FC<FeedSkeletonProps> = ({ count = 3 }) => {
  const [isSlowNetwork, setIsSlowNetwork] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => {
      setIsSlowNetwork(true);
    }, 2200);
    return () => clearTimeout(timer);
  }, []);

  return (
    <div className="flex flex-col gap-3" aria-busy="true" aria-label="در حال بارگذاری محتوا">
      {isSlowNetwork && (
        <div className="flex items-center justify-between gap-2 px-3.5 py-2 rounded-xl bg-[var(--surface-card)] border border-[var(--border-subtle)] text-[11px] text-[var(--text-secondary)]">
          <div className="flex items-center gap-2">
            <span className="material-symbols-outlined text-sm text-indigo-500 animate-spin">sync</span>
            <span className="font-semibold">سرعت اینترنت کمی پایین است؛ در حال دریافت ایمن اطلاعات از سرور...</span>
          </div>
        </div>
      )}

      {Array.from({ length: count }).map((_, idx) => {
        const variant = idx % 3;
        return (
          <div
            key={idx}
            className="rounded-2xl p-3.5 sm:p-4 bg-[var(--surface-card)] border border-[var(--border-subtle)] shadow-2xs relative overflow-hidden"
          >
            {/* Subtle category accent line */}
            <div className="absolute right-0 top-3 bottom-3 w-0.5 rounded-l-full skeleton-shimmer" />

            {/* Card Meta Bar Skeleton */}
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <div className="w-4 h-4 rounded-md skeleton-shimmer border border-[var(--border-inner)]" />
                <div className="w-16 h-5 rounded-full skeleton-shimmer" />
                <div className="w-10 h-3 rounded skeleton-shimmer" />
                <div className="w-14 h-3 rounded skeleton-shimmer" />
              </div>
              <div className="flex items-center gap-1.5">
                <div className="w-6 h-6 rounded-lg skeleton-shimmer" />
                <div className="w-6 h-6 rounded-lg skeleton-shimmer" />
              </div>
            </div>

            {/* Card Body Variants */}
            {variant === 0 && (
              <div className="space-y-2">
                <div className="h-3.5 w-11/12 rounded-md skeleton-shimmer" />
                <div className="h-3.5 w-4/5 rounded-md skeleton-shimmer" />
                <div className="h-3.5 w-2/5 rounded-md skeleton-shimmer" />
                <div className="flex justify-end pt-2">
                  <div className="h-6 w-20 rounded-lg skeleton-shimmer" />
                </div>
              </div>
            )}

            {variant === 1 && (
              <div className="flex items-center gap-3 p-2.5 rounded-xl bg-[var(--surface-subtle)] border border-[var(--border-inner)]">
                <div className="w-10 h-10 rounded-lg skeleton-shimmer shrink-0" />
                <div className="flex-1 space-y-1.5 min-w-0">
                  <div className="h-3 w-40 max-w-full rounded skeleton-shimmer" />
                  <div className="h-2.5 w-24 rounded skeleton-shimmer" />
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <div className="w-7 h-7 rounded-lg skeleton-shimmer" />
                  <div className="w-7 h-7 rounded-lg skeleton-shimmer" />
                </div>
              </div>
            )}

            {variant === 2 && (
              <div className="space-y-2.5">
                <div className="flex items-start gap-2.5 p-3 rounded-xl bg-[var(--surface-subtle)] border border-[var(--border-inner)]">
                  <div className="w-8 h-8 rounded-lg skeleton-shimmer shrink-0" />
                  <div className="flex-1 space-y-1.5">
                    <div className="h-3 w-36 rounded skeleton-shimmer" />
                    <div className="h-2.5 w-52 max-w-full rounded skeleton-shimmer" />
                  </div>
                </div>
                <div className="flex justify-end gap-2">
                  <div className="h-6 w-16 rounded-lg skeleton-shimmer" />
                  <div className="h-6 w-20 rounded-lg skeleton-shimmer" />
                </div>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
};

export const CategoryTabsSkeleton: React.FC = () => (
  <div className="flex items-center justify-between gap-2 overflow-hidden w-full">
    <div className="flex items-center gap-1.5">
      <div className="h-7 w-16 rounded-xl skeleton-shimmer border border-[var(--border-inner)]" />
      <div className="h-7 w-20 rounded-xl skeleton-shimmer border border-[var(--border-inner)]" />
      <div className="h-7 w-16 rounded-xl skeleton-shimmer border border-[var(--border-inner)]" />
      <div className="h-7 w-20 rounded-xl skeleton-shimmer border border-[var(--border-inner)]" />
    </div>
    <div className="h-7 w-16 rounded-xl skeleton-shimmer border border-[var(--border-inner)] shrink-0" />
  </div>
);

export const SideNavCategoriesSkeleton: React.FC = () => (
  <div className="space-y-1.5">
    {Array.from({ length: 4 }).map((_, i) => (
      <div
        key={i}
        className="flex items-center justify-between px-3 py-2 rounded-xl border border-[var(--border-inner)] bg-[var(--surface-subtle)]"
      >
        <div className="flex items-center gap-2">
          <div className="w-4 h-4 rounded skeleton-shimmer" />
          <div className="w-20 h-3 rounded skeleton-shimmer" />
        </div>
        <div className="w-6 h-4 rounded-full skeleton-shimmer" />
      </div>
    ))}
  </div>
);
