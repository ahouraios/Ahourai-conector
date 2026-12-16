import React, { useState, useRef, useEffect } from 'react';
import { uploadCustomLogo, resetCustomLogo, fetchAppInfo } from '../utils/api';

interface LogoManagerModalProps {
  isOpen: boolean;
  onClose: () => void;
  onLogoUpdated: (newLogoUrl: string | null) => void;
  showToast: (msg: string, type?: 'success' | 'error') => void;
}

export const LogoManagerModal: React.FC<LogoManagerModalProps> = ({
  isOpen,
  onClose,
  onLogoUpdated,
  showToast,
}) => {
  const [currentLogoUrl, setCurrentLogoUrl] = useState<string>('/logo.svg');
  const [hasCustomLogo, setHasCustomLogo] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [isResetting, setIsResetting] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen) {
      loadLogoStatus();
    }
  }, [isOpen]);

  const loadLogoStatus = async () => {
    setIsLoading(true);
    try {
      const info = await fetchAppInfo();
      setHasCustomLogo(info.hasCustomIcon);
      setCurrentLogoUrl(info.iconUrl);
    } catch {
      setCurrentLogoUrl(`/api/app-icon?t=${Date.now()}`);
    } finally {
      setIsLoading(false);
    }
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      if (!file.type.startsWith('image/')) {
        showToast('لطفاً یک فایل تصویری معتبر (PNG, JPG, SVG, WebP) انتخاب کنید', 'error');
        return;
      }
      setSelectedFile(file);
      if (previewUrl) URL.revokeObjectURL(previewUrl);
      const url = URL.createObjectURL(file);
      setPreviewUrl(url);
    }
  };

  const handleSaveLogo = async () => {
    if (!selectedFile) return;
    setIsUploading(true);
    try {
      const res = await uploadCustomLogo(selectedFile);
      setHasCustomLogo(true);
      setCurrentLogoUrl(res.iconUrl);
      setSelectedFile(null);
      if (previewUrl) {
        URL.revokeObjectURL(previewUrl);
        setPreviewUrl(null);
      }
      onLogoUpdated(res.iconUrl);
      showToast('لوگوی اختصاصی با موفقیت در هاست ذخیره شد و اعمال گردید', 'success');
      onClose();
    } catch (err: any) {
      showToast(err.message || 'خطا در ذخیره لوگو در هاست', 'error');
    } finally {
      setIsUploading(false);
    }
  };

  const handleResetToDefault = async () => {
    setIsResetting(true);
    try {
      await resetCustomLogo();
      setHasCustomLogo(false);
      setCurrentLogoUrl('/logo.svg');
      setSelectedFile(null);
      if (previewUrl) {
        URL.revokeObjectURL(previewUrl);
        setPreviewUrl(null);
      }
      onLogoUpdated(null);
      showToast('لوگوی سامانه به حالت پیش‌فرض بازگشت', 'success');
      onClose();
    } catch (err: any) {
      showToast(err.message || 'خطا در بازنشانی لوگو', 'error');
    } finally {
      setIsResetting(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="bg-[var(--surface-card)] text-[var(--text-primary)] rounded-3xl max-w-md w-full p-5 shadow-2xl border border-[var(--border-subtle)] flex flex-col gap-4"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="flex items-center justify-between pb-3 border-b border-[var(--border-inner)]">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-300 border border-indigo-200/70 dark:border-indigo-800/70 flex items-center justify-center">
              <span className="material-symbols-outlined text-[18px]">palette</span>
            </div>
            <div>
              <h3 className="font-bold text-[var(--text-primary)] text-xs sm:text-sm">
                مدیریت لوگو و آیکون اختصاصی
              </h3>
              <p className="text-[10px] text-[var(--text-muted)]">
                شخصی‌سازی لوگوی وب، تب مرورگر و آیکون نصب موبایل
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-xl border border-[var(--border-inner)] bg-[var(--surface-subtle)] text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-hover)] transition cursor-pointer"
          >
            <span className="material-symbols-outlined text-[16px]">close</span>
          </button>
        </div>

        {/* Current / Preview Logo View */}
        <div className="flex flex-col items-center justify-center p-4 bg-[var(--surface-subtle)] rounded-2xl border border-[var(--border-inner)] gap-2.5">
          <span className="text-[11px] font-semibold text-[var(--text-muted)]">
            {previewUrl ? 'پیش‌نمایش لوگوی جدید (ذخیره نشده)' : 'لوگوی فعال فعلی:'}
          </span>
          <div className="w-20 h-20 rounded-2xl bg-[var(--surface-card)] border border-[var(--border-inner)] flex items-center justify-center p-2 relative overflow-hidden">
            {isLoading ? (
              <div className="w-full h-full rounded-xl skeleton-shimmer" />
            ) : (
              <img
                src={previewUrl || currentLogoUrl}
                alt="App Logo"
                className="w-full h-full object-contain"
                onError={(e) => {
                  (e.target as HTMLImageElement).src = '/logo.svg';
                }}
              />
            )}
          </div>
          <div className="flex items-center gap-1.5 text-[10px] font-bold">
            {isLoading ? (
              <div className="h-5 w-28 rounded-full skeleton-shimmer" />
            ) : hasCustomLogo ? (
              <span className="text-emerald-700 dark:text-emerald-200 bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 px-2.5 py-0.5 rounded-full">
                ✓ لوگوی سفارشی در هاست فعال است
              </span>
            ) : (
              <span className="text-[var(--text-secondary)] bg-[var(--surface-card)] border border-[var(--border-inner)] px-2.5 py-0.5 rounded-full">
                لوگوی پیش‌فرض اهورایی
              </span>
            )}
          </div>
        </div>

        {/* Upload Zone */}
        <div className="flex flex-col gap-2">
          <input
            type="file"
            ref={fileInputRef}
            onChange={handleFileSelect}
            accept="image/png,image/jpeg,image/svg+xml,image/webp"
            className="hidden"
          />

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="flex items-center justify-center gap-2 border border-dashed border-indigo-300 dark:border-indigo-700 hover:border-indigo-500 bg-indigo-50/40 dark:bg-indigo-950/40 hover:bg-indigo-50/80 dark:hover:bg-indigo-950/70 text-indigo-700 dark:text-indigo-200 p-3.5 rounded-2xl transition cursor-pointer text-[11px] font-bold"
          >
            <span className="material-symbols-outlined text-lg">cloud_upload</span>
            <span>
              {selectedFile ? `تغییر فایل انتخابی (${selectedFile.name})` : 'انتخاب فایل لوگوی جدید از دستگاه'}
            </span>
          </button>

          <p className="text-[10px] text-[var(--text-muted)] text-center leading-normal">
            فایل‌های PNG، JPG، SVG و WebP با ابعاد مربعی (مثلاً ۵۱۲×۵۱۲) بهترین نتیجه را دارند.
          </p>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center justify-between gap-2 pt-2 border-t border-[var(--border-inner)]">
          {hasCustomLogo ? (
            <button
              type="button"
              onClick={handleResetToDefault}
              disabled={isResetting || isUploading}
              className="text-[11px] font-bold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/50 px-3 py-1.5 rounded-xl border border-transparent hover:border-rose-200 dark:hover:border-rose-800 transition cursor-pointer disabled:opacity-50"
            >
              {isResetting ? 'در حال بازنشانی...' : 'بازگشت به پیش‌فرض'}
            </button>
          ) : (
            <div />
          )}

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-3.5 py-1.5 rounded-xl text-[11px] font-bold text-[var(--text-secondary)] bg-[var(--surface-subtle)] hover:bg-[var(--surface-hover)] border border-[var(--border-inner)] transition cursor-pointer"
            >
              انصراف
            </button>
            <button
              type="button"
              onClick={handleSaveLogo}
              disabled={!selectedFile || isUploading}
              className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-[11px] font-bold text-white bg-indigo-600 hover:bg-indigo-700 transition active:scale-95 cursor-pointer disabled:opacity-50 disabled:pointer-events-none"
            >
              <span className="material-symbols-outlined text-[14px]">
                {isUploading ? 'sync' : 'save'}
              </span>
              <span>{isUploading ? 'در حال ذخیره در هاست...' : 'ذخیره در هاست'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
