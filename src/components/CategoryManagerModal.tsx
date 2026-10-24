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
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="bg-white w-full max-w-md rounded-2xl border border-[#e2e8f0] p-6 shadow-2xl relative transition-all max-h-[90vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between pb-3.5 border-b border-slate-200">
          <div className="flex items-center gap-2.5">
            <span className="flex items-center justify-center w-8 h-8 rounded-lg bg-indigo-50 text-indigo-600">
              <span className="material-symbols-outlined text-lg">tune</span>
            </span>
            <h3 className="font-bold text-slate-900 text-base">مدیریت دسته‌بندی‌ها</h3>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-slate-700 p-1 rounded-lg hover:bg-slate-100 transition-colors cursor-pointer"
          >
            <span className="material-symbols-outlined">close</span>
          </button>
        </div>

        {/* Body */}
        <div className="py-4 space-y-4 overflow-y-auto flex-1 pr-1">
          {/* Add Category Form */}
          <form onSubmit={handleAdd} className="space-y-3 bg-slate-50 p-4 rounded-2xl border border-slate-200">
            <label className="block text-xs font-bold text-slate-800">افزودن دسته جدید</label>
            <div className="flex gap-2">
              <input
                type="text"
                value={newCatName}
                onChange={(e) => setNewCatName(e.target.value)}
                placeholder="عنوان دسته (مثلا: حسابداری، اسناد، مقالات...)"
                className="flex-1 bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-indigo-500 text-slate-800 font-medium"
              />
              <button
                type="submit"
                disabled={!newCatName.trim()}
                className="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-1 transition cursor-pointer disabled:opacity-40 disabled:pointer-events-none shrink-0 shadow-2xs"
              >
                <span className="material-symbols-outlined text-base">add</span>
                <span>افزودن</span>
              </button>
            </div>

            {/* Color Swatches */}
            <div className="flex items-center gap-2 pt-1">
              <span className="text-xs text-slate-500 font-medium">رنگ نشانه:</span>
              <div className="flex gap-2 flex-wrap">
                {CATEGORY_COLORS.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => setSelectedColor(c.id)}
                    className={`w-6 h-6 rounded-full ${c.bg} flex items-center justify-center transition-transform cursor-pointer ${
                      selectedColor === c.id ? 'ring-2 ring-indigo-600 ring-offset-2 scale-110' : 'opacity-80 hover:opacity-100'
                    }`}
                  />
                ))}
              </div>
            </div>
          </form>

          {/* List of current categories */}
          <div className="space-y-2">
            <span className="text-xs font-bold text-slate-600">دسته‌های تعریف‌شده:</span>
            {localCategories.length === 0 ? (
              <p className="text-xs text-slate-500 text-center py-4 bg-slate-50 rounded-xl border border-slate-200">
                هیچ دسته‌ای تعریف نشده است.
              </p>
            ) : (
              localCategories.map((c) => {
                const colorObj = CATEGORY_COLORS.find((co) => co.id === c.color) || CATEGORY_COLORS[0];
                return (
                  <div
                    key={c.id}
                    className="flex items-center justify-between p-3 bg-slate-50 border border-slate-200 rounded-xl text-xs"
                  >
                    <div className="flex items-center gap-2.5">
                      <span className={`w-3.5 h-3.5 rounded-full ${colorObj.bg}`} />
                      <span className="font-bold text-slate-800">{c.name}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleDelete(c.id)}
                      className="text-slate-400 hover:text-rose-600 p-1 rounded-lg hover:bg-rose-50 transition-colors cursor-pointer"
                      title="حذف دسته"
                    >
                      <span className="material-symbols-outlined text-base">delete</span>
                    </button>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Footer actions */}
        <div className="pt-3 border-t border-slate-200 flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl transition cursor-pointer"
          >
            انصراف
          </button>
          <button
            type="button"
            onClick={handleSaveAndClose}
            className="px-5 py-2 text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl transition shadow-2xs active:scale-95 cursor-pointer"
          >
            ذخیره و اعمال
          </button>
        </div>
      </div>
    </div>
  );
};
