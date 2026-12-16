import React, { useState } from 'react';
import { Category } from '../types';

export const CATEGORY_COLORS = [
  { id: 'cyan', name: 'فیروزه‌ای', bg: 'bg-[#06b6d4]', text: 'text-cyan-800', lightBg: 'bg-cyan-50' },
  { id: 'blue', name: 'کار (آبی)', bg: 'bg-blue-600', text: 'text-blue-800', lightBg: 'bg-blue-50' },
  { id: 'emerald', name: 'شخصی (سبز)', bg: 'bg-emerald-600', text: 'text-emerald-800', lightBg: 'bg-emerald-50' },
  { id: 'purple', name: 'رسانه (بنفش)', bg: 'bg-purple-600', text: 'text-purple-800', lightBg: 'bg-purple-50' },
  { id: 'amber', name: 'پیوندها (نارنجی)', bg: 'bg-amber-600', text: 'text-amber-800', lightBg: 'bg-amber-50' },
  { id: 'rose', name: 'قرمز', bg: 'bg-rose-600', text: 'text-rose-800', lightBg: 'bg-rose-50' },
];

interface CategoryManagerModalProps {
  isOpen: boolean;
  onClose: () => void;
  categories: Category[];
  onSaveCategories: (categories: Category[]) => void;
}

export const CategoryManagerModal: React.FC<CategoryManagerModalProps> = ({
  isOpen,
  onClose,
  categories,
  onSaveCategories,
}) => {
  const [newCatName, setNewCatName] = useState('');
  const [selectedColor, setSelectedColor] = useState('cyan');
  const [localCategories, setLocalCategories] = useState<Category[]>(categories);

  React.useEffect(() => {
    setLocalCategories(categories);
  }, [categories]);

  if (!isOpen) return null;

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCatName.trim()) return;

    const newCat: Category = {
      id: 'cat_' + Date.now(),
      name: newCatName.trim(),
      color: selectedColor,
    };

    const updated = [...localCategories, newCat];
    setLocalCategories(updated);
    setNewCatName('');
  };

  const handleDelete = (id: string) => {
    const updated = localCategories.filter((c) => c.id !== id);
    setLocalCategories(updated);
  };

  const handleSaveAndClose = () => {
    onSaveCategories(localCategories);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="bg-[var(--surface-card)] text-[var(--text-primary)] w-full max-w-md rounded-2xl border border-[var(--border-subtle)] p-5 shadow-2xl relative transition-all max-h-[90vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b border-[var(--border-inner)]">
          <div className="flex items-center gap-2.5">
            <span className="flex items-center justify-center w-8 h-8 rounded-lg bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-300 border border-indigo-200/70 dark:border-indigo-800/70">
              <span className="material-symbols-outlined text-[16px]">tune</span>
            </span>
            <h3 className="font-bold text-[var(--text-primary)] text-xs sm:text-sm">مدیریت دسته‌بندی‌ها</h3>
          </div>
          <button
            onClick={onClose}
            className="text-[var(--text-muted)] hover:text-[var(--text-primary)] p-1.5 rounded-xl border border-[var(--border-inner)] bg-[var(--surface-subtle)] hover:bg-[var(--surface-hover)] transition-colors cursor-pointer"
          >
            <span className="material-symbols-outlined text-[16px]">close</span>
          </button>
        </div>

        {/* Body */}
        <div className="py-3.5 space-y-3.5 overflow-y-auto flex-1 pl-0.5">
          {/* Add Category Form */}
          <form onSubmit={handleAdd} className="space-y-3 bg-[var(--surface-subtle)] p-3.5 rounded-2xl border border-[var(--border-inner)]">
            <label className="block text-[11px] font-bold text-[var(--text-secondary)]">افزودن دسته جدید</label>
            <div className="flex gap-2">
              <input
                type="text"
                value={newCatName}
                onChange={(e) => setNewCatName(e.target.value)}
                placeholder="عنوان دسته (مثلا: حسابداری، اسناد، مقالات...)"
                className="flex-1 bg-[var(--surface-card)] border border-[var(--border-inner)] rounded-xl px-3 py-1.5 text-xs focus:outline-none focus:border-indigo-500 text-[var(--text-primary)] placeholder-[var(--text-muted)] font-medium"
              />
              <button
                type="submit"
                disabled={!newCatName.trim()}
                className="bg-indigo-600 hover:bg-indigo-700 text-white px-3.5 py-1.5 rounded-xl text-[11px] font-bold flex items-center gap-1 transition cursor-pointer disabled:opacity-40 disabled:pointer-events-none shrink-0"
              >
                <span className="material-symbols-outlined text-[15px]">add</span>
                <span>افزودن</span>
              </button>
            </div>

            {/* Color Swatches */}
            <div className="flex items-center gap-2 pt-0.5">
              <span className="text-[11px] text-[var(--text-muted)] font-medium">رنگ نشانه:</span>
              <div className="flex gap-2 flex-wrap">
                {CATEGORY_COLORS.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => setSelectedColor(c.id)}
                    className={`w-5 h-5 rounded-full ${c.bg} flex items-center justify-center transition-transform cursor-pointer border border-black/15 dark:border-white/20 ${
                      selectedColor === c.id ? 'ring-2 ring-indigo-500 ring-offset-2 ring-offset-[var(--surface-subtle)] scale-110' : 'opacity-80 hover:opacity-100'
                    }`}
                  />
                ))}
              </div>
            </div>
          </form>

          {/* List */}
          <div className="space-y-1.5">
            <span className="text-[11px] font-bold text-[var(--text-secondary)] block">دسته‌های تعریف‌شده:</span>
            {localCategories.length === 0 ? (
              <p className="text-[11px] text-[var(--text-muted)] text-center py-4 bg-[var(--surface-subtle)] rounded-xl border border-[var(--border-inner)]">
                هیچ دسته‌ای تعریف نشده است.
              </p>
            ) : (
              localCategories.map((c) => {
                const colorObj = CATEGORY_COLORS.find((co) => co.id === c.color) || CATEGORY_COLORS[0];
                return (
                  <div
                    key={c.id}
                    className="flex items-center justify-between p-2.5 bg-[var(--surface-subtle)] border border-[var(--border-inner)] rounded-xl text-xs"
                  >
                    <div className="flex items-center gap-2">
                      <span className={`w-3 h-3 rounded-full ${colorObj.bg} border border-black/10`} />
                      <span className="font-bold text-[var(--text-primary)]">{c.name}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleDelete(c.id)}
                      className="text-[var(--text-muted)] hover:text-rose-600 dark:hover:text-rose-400 p-1 rounded-lg hover:bg-rose-50 dark:hover:bg-rose-950/50 transition-colors cursor-pointer"
                      title="حذف دسته"
                    >
                      <span className="material-symbols-outlined text-[15px]">delete</span>
                    </button>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Footer actions */}
        <div className="pt-3 border-t border-[var(--border-inner)] flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="px-3.5 py-1.5 text-[11px] font-semibold text-[var(--text-secondary)] bg-[var(--surface-subtle)] hover:bg-[var(--surface-hover)] border border-[var(--border-inner)] rounded-xl transition cursor-pointer"
          >
            انصراف
          </button>
          <button
            type="button"
            onClick={handleSaveAndClose}
            className="px-4 py-1.5 text-[11px] font-bold text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl transition active:scale-95 cursor-pointer"
          >
            ذخیره و اعمال
          </button>
        </div>
      </div>
    </div>
  );
};
