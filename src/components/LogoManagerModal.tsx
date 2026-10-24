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
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-200">
      <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-100 flex flex-col gap-5">
        {/* Modal Header */}
        <div className="flex items-center justify-between pb-3 border-b border-slate-100">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center shadow-xs">
              <span className="material-symbols-outlined text-xl">palette</span>
            </div>
            <div>
              <h3 className="font-bold text-slate-900 text-sm sm:text-base">
                مدیریت لوگو و آیکون اختصاصی
              </h3>
              <p className="text-[11px] text-slate-500">
                شخصی‌سازی لوگوی وب، تب مرورگر و آیکون نصب موبایل
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-xl text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition cursor-pointer"
          >
            <span className="material-symbols-outlined text-lg">close</span>
          </button>
        </div>

        {/* Current / Preview Logo View */}
        <div className="flex flex-col items-center justify-center p-4 bg-slate-50 rounded-2xl border border-slate-200/80 gap-3">
          <span className="text-xs font-semibold text-slate-500">
            {previewUrl ? 'پیش‌نمایش لوگوی جدید (ذخیره نشده)' : 'لوگوی فعال فعلی:'}
          </span>
          <div className="w-24 h-24 rounded-2xl bg-white border border-slate-200 shadow-sm flex items-center justify-center p-2.5 relative group overflow-hidden">
            <img
              src={previewUrl || currentLogoUrl}
              alt="App Logo"
              className="w-full h-full object-contain"
              onError={(e) => {
                (e.target as HTMLImageElement).src = '/logo.svg';
              }}
            />
          </div>
          <div className="flex items-center gap-1.5 text-[11px] font-bold">
            {hasCustomLogo ? (
              <span className="text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 rounded-full">
                ✓ لوگوی سفارشی در هاست فعال است
              </span>
            ) : (
              <span className="text-slate-600 bg-slate-100 border border-slate-200 px-2.5 py-0.5 rounded-full">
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
            className="flex items-center justify-center gap-2 border-2 border-dashed border-indigo-200 hover:border-indigo-400 bg-indigo-50/40 hover:bg-indigo-50/80 text-indigo-700 p-4 rounded-2xl transition cursor-pointer text-xs font-bold"
          >
            <span className="material-symbols-outlined text-xl">cloud_upload</span>
            <span>
              {selectedFile ? `تغییر فایل انتخابی (${selectedFile.name})` : 'انتخاب فایل لوگوی جدید از دستگاه'}
            </span>
          </button>

          <p className="text-[10px] text-slate-400 text-center leading-normal">
            فایل‌های PNG، JPG، SVG و WebP با ابعاد مربعی (مثلاً ۵۱۲×۵۱۲) بهترین نتیجه را دارند.
          </p>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-100">
          {hasCustomLogo ? (
            <button
              type="button"
              onClick={handleResetToDefault}
              disabled={isResetting || isUploading}
              className="text-xs font-bold text-rose-600 hover:text-rose-700 hover:bg-rose-50 px-3 py-2 rounded-xl transition cursor-pointer disabled:opacity-50"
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
              className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100 transition cursor-pointer"
            >
              انصراف
            </button>
            <button
              type="button"
              onClick={handleSaveLogo}
              disabled={!selectedFile || isUploading}
              className="flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-700 transition shadow-sm active:scale-95 cursor-pointer disabled:opacity-50 disabled:pointer-events-none"
            >
              <span className="material-symbols-outlined text-sm">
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
