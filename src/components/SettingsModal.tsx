import React, { useState, useRef } from 'react';
import { AppTheme } from '../types';
import { uploadCustomLogo, resetCustomLogo, updateAppName, setRoomRetention } from '../utils/api';
import { toPersianDigits } from '../utils/helpers';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  appName: string;
  onAppNameChange: (newName: string) => void;
  logoUrl: string;
  onLogoChange: (newUrl: string) => void;
  currentTheme: AppTheme;
  onThemeChange: (theme: AppTheme) => void;
  roomId: string;
  roomPin?: string;
  retentionHours: number;
  onRetentionChange: (hours: number) => void;
  showToast: (msg: string, type?: 'success' | 'error') => void;
  onExportRoom?: () => void;
  isExporting?: boolean;
}

type TabType = 'general' | 'theme' | 'storage';

export const SettingsModal: React.FC<SettingsModalProps> = ({
  isOpen,
  onClose,
  appName,
  onAppNameChange,
  logoUrl,
  onLogoChange,
  currentTheme,
  onThemeChange,
  roomId,
  roomPin,
  retentionHours,
  onRetentionChange,
  showToast,
  onExportRoom,
  isExporting = false,
}) => {
  const [activeTab, setActiveTab] = useState<TabType>('general');

  // App Name State
  const [editingAppName, setEditingAppName] = useState(appName);
  const [isSavingName, setIsSavingName] = useState(false);

  // Logo Upload State
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [isUploadingLogo, setIsUploadingLogo] = useState(false);
  const [isResettingLogo, setIsResettingLogo] = useState(false);
  const logoInputRef = useRef<HTMLInputElement>(null);

  // Retention State
  const isCustomInitial =
    retentionHours > 0 && ![0, 24, 72, 168].includes(retentionHours);
  const [selectedHours, setSelectedHours] = useState<number>(
    isCustomInitial ? -1 : retentionHours || 0
  );
  const [customDays, setCustomDays] = useState<string>(
    isCustomInitial ? String(Math.max(1, Math.round(retentionHours / 24))) : '3'
  );
  const [isSavingRetention, setIsSavingRetention] = useState(false);

  if (!isOpen) return null;

  const handleSaveAppName = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = editingAppName.trim();
    if (!trimmed) {
      showToast('لطفاً یک نام معتبر وارد کنید', 'error');
      return;
    }
    setIsSavingName(true);
    try {
      const res = await updateAppName(trimmed);
      if (res.success) {
        onAppNameChange(res.appName);
        showToast('نام سامانه با موفقیت در هاست ذخیره و بروز شد', 'success');
      }
    } catch (err: any) {
      showToast(err.message || 'خطا در ذخیره نام برنامه', 'error');
    } finally {
      setIsSavingName(false);
    }
  };

  const handleLogoFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      if (!file.type.startsWith('image/')) {
        showToast('لطفاً یک فایل تصویری (PNG, JPG, SVG, WebP) انتخاب کنید', 'error');
        return;
      }
      setSelectedFile(file);
      const url = URL.createObjectURL(file);
      setPreviewUrl(url);
    }
  };

  const handleUploadLogo = async () => {
    if (!selectedFile) return;
    setIsUploadingLogo(true);
    try {
      const res = await uploadCustomLogo(selectedFile);
      if (res.success) {
        const freshUrl = `/api/app-icon?t=${Date.now()}`;
        onLogoChange(freshUrl);
        showToast('لوگو با موفقیت در هاست آپلود و برای تمام کاربران فعال شد', 'success');
        setSelectedFile(null);
        setPreviewUrl(null);
      }
    } catch (err: any) {
      showToast(err.message || 'خطا در آپلود لوگو در هاست', 'error');
    } finally {
      setIsUploadingLogo(false);
    }
  };

  const handleResetLogo = async () => {
    setIsResettingLogo(true);
    try {
      const res = await resetCustomLogo();
      if (res.success) {
        const freshUrl = `/logo.svg?t=${Date.now()}`;
        onLogoChange(freshUrl);
        showToast('لوگوی سامانه به حالت پیش‌فرض بازگشت', 'success');
        setSelectedFile(null);
        setPreviewUrl(null);
      }
    } catch (err: any) {
      showToast(err.message || 'خطا در بازگردانی لوگو', 'error');
    } finally {
      setIsResettingLogo(false);
    }
  };

  const computedTargetHours =
    selectedHours === -1
      ? Math.max(1, parseInt(customDays, 10) || 1) * 24
      : selectedHours;

  const handleSaveRetention = async () => {
    setIsSavingRetention(true);
    try {
      const res = await setRoomRetention(roomId, computedTargetHours, roomPin);
      if (res.success) {
        onRetentionChange(res.retentionHours);
        showToast(res.message || 'تنظیمات نگهداری اتاق ذخیره شد', 'success');
      }
    } catch (err: any) {
      showToast(err.message || 'خطا در ذخیره تنظیمات نگهداری', 'error');
    } finally {
      setIsSavingRetention(false);
    }
  };

  const themeOptions: { id: AppTheme; name: string; desc: string; colors: string[] }[] = [
    {
      id: 'ocean',
      name: 'اهورایی لاجوردی (پیش‌فرض)',
      desc: 'آبی فیروزه‌ای و نیلی آرامش‌بخش',
      colors: ['#0284c7', '#4f46e5', '#f8fafc'],
    },
    {
      id: 'gold',
      name: 'زرین و کهربایی',
      desc: 'تم اشرافی طلایی، گرم و پرانرژی',
      colors: ['#d97706', '#b45309', '#fefce8'],
    },
    {
      id: 'emerald',
      name: 'زمردی و نعنایی',
      desc: 'سبز طبیعت، تمرکز و خوانایی بالا',
      colors: ['#059669', '#0d9488', '#f0fdf4'],
    },
    {
      id: 'dark',
      name: 'تاریک مدرن (Dark Mode)',
      desc: 'مشکی زغالی شیک، بدون خستگی چشم در شب',
      colors: ['#0f172a', '#1e293b', '#38bdf8'],
    },
    {
      id: 'minimal',
      name: 'مینیمال روشن',
      desc: 'خاکستری سرد و نقره‌ای بسیار ساده',
      colors: ['#475569', '#64748b', '#ffffff'],
    },
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/60 backdrop-blur-xs overflow-y-auto"
      onClick={onClose}
    >
      <div
        className="bg-[var(--surface-card)] text-[var(--text-primary)] border border-[var(--border-subtle)] rounded-3xl w-full max-w-xl max-h-[92vh] flex flex-col shadow-2xl overflow-hidden transition-all text-right"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-4 sm:px-5 py-3.5 border-b border-[var(--border-inner)] bg-[var(--surface-subtle)]">
          <div className="flex items-center gap-2.5">
            <span className="flex items-center justify-center w-8 h-8 rounded-xl bg-gradient-to-tr from-sky-500 to-indigo-600 text-white border border-indigo-700/30">
              <span className="material-symbols-outlined text-[18px]">settings</span>
            </span>
            <div>
              <h2 className="text-xs sm:text-sm font-bold text-[var(--text-primary)]">
                تنظیمات و سفارشی‌سازی سامانه
              </h2>
              <p className="text-[10px] text-[var(--text-muted)]">
                شخصی‌سازی نام، لوگو، تم ظاهری و مدیریت فضای هاست
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-xl border border-[var(--border-inner)] bg-[var(--surface-card)] text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-hover)] transition cursor-pointer"
          >
            <span className="material-symbols-outlined text-[18px]">close</span>
          </button>
        </div>

        {/* Tab Navigation */}
        <div className="flex items-center gap-1.5 px-4 sm:px-5 py-2 border-b border-[var(--border-inner)] bg-[var(--surface-card)] overflow-x-auto scrollbar-none">
          <button
            type="button"
            onClick={() => setActiveTab('general')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-[11px] font-bold border transition whitespace-nowrap cursor-pointer ${
              activeTab === 'general'
                ? 'bg-indigo-600 text-white border-indigo-600 shadow-2xs'
                : 'text-[var(--text-secondary)] bg-[var(--surface-subtle)] border-[var(--border-inner)] hover:bg-[var(--surface-hover)] hover:text-[var(--text-primary)]'
            }`}
          >
            <span className="material-symbols-outlined text-[14px]">badge</span>
            <span>نام و لوگوی برنامه</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('theme')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-[11px] font-bold border transition whitespace-nowrap cursor-pointer ${
              activeTab === 'theme'
                ? 'bg-indigo-600 text-white border-indigo-600 shadow-2xs'
                : 'text-[var(--text-secondary)] bg-[var(--surface-subtle)] border-[var(--border-inner)] hover:bg-[var(--surface-hover)] hover:text-[var(--text-primary)]'
            }`}
          >
            <span className="material-symbols-outlined text-[14px]">palette</span>
            <span>تم و رنگ‌بندی</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('storage')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-[11px] font-bold border transition whitespace-nowrap cursor-pointer ${
              activeTab === 'storage'
                ? 'bg-indigo-600 text-white border-indigo-600 shadow-2xs'
                : 'text-[var(--text-secondary)] bg-[var(--surface-subtle)] border-[var(--border-inner)] hover:bg-[var(--surface-hover)] hover:text-[var(--text-primary)]'
            }`}
          >
            <span className="material-symbols-outlined text-[14px]">auto_delete</span>
            <span>پاکسازی و فضای هاست</span>
          </button>
        </div>

        {/* Tab Contents */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4">
          {/* TAB 1: General */}
          {activeTab === 'general' && (
            <div className="space-y-4">
              {/* Change App Name */}
              <div className="bg-[var(--surface-subtle)] border border-[var(--border-inner)] rounded-2xl p-4 space-y-2.5">
                <div className="flex items-center gap-2">
                  <span className="material-symbols-outlined text-indigo-600 dark:text-indigo-400 text-[16px]">
                    edit
                  </span>
                  <label className="text-xs font-bold text-[var(--text-primary)]">
                    نام اختصاصی اپلیکیشن:
                  </label>
                </div>
                <p className="text-[11px] text-[var(--text-muted)] leading-relaxed">
                  می‌توانید عنوان برنامه را به نام شرکت، تیم یا برند اختصاصی خود تغییر دهید. این نام در تمام دستگاه‌ها نمایش داده خواهد شد.
                </p>
                <form onSubmit={handleSaveAppName} className="flex items-center gap-2">
                  <input
                    type="text"
                    value={editingAppName}
                    onChange={(e) => setEditingAppName(e.target.value)}
                    placeholder="مثال: رابط اهورایی یا پیوند سازمانی"
                    className="flex-1 bg-[var(--surface-card)] border border-[var(--border-inner)] rounded-xl px-3 py-2 text-xs text-[var(--text-primary)] placeholder-[var(--text-muted)] focus:outline-none focus:border-indigo-500 font-bold"
                  />
                  <button
                    type="submit"
                    disabled={isSavingName || !editingAppName.trim() || editingAppName.trim() === appName}
                    className="bg-indigo-600 hover:bg-indigo-700 text-white text-[11px] font-bold px-3.5 py-2 rounded-xl border border-indigo-700/40 transition active:scale-95 cursor-pointer disabled:opacity-40 disabled:pointer-events-none shrink-0"
                  >
                    {isSavingName ? 'در حال ذخیره...' : 'ذخیره نام'}
                  </button>
                </form>
              </div>

              {/* Upload Custom Logo */}
              <div className="bg-[var(--surface-subtle)] border border-[var(--border-inner)] rounded-2xl p-4 space-y-3">
                <div className="flex items-center gap-2">
                  <span className="material-symbols-outlined text-indigo-600 dark:text-indigo-400 text-[16px]">
                    image
                  </span>
                  <label className="text-xs font-bold text-[var(--text-primary)]">
                    لوگو و آیکون اپلیکیشن (ذخیره مستقیم در هاست):
                  </label>
                </div>

                <div className="flex flex-col sm:flex-row items-center gap-3.5 bg-[var(--surface-card)] p-3.5 rounded-xl border border-[var(--border-inner)]">
                  <div className="w-18 h-18 rounded-2xl border border-dashed border-indigo-300 dark:border-indigo-600 flex items-center justify-center p-2 bg-[var(--surface-subtle)] shrink-0 overflow-hidden">
                    <img
                      src={previewUrl || logoUrl}
                      alt="لوگوی فعال"
                      className="max-h-full max-w-full object-contain"
                      onError={(e) => {
                        (e.target as HTMLElement).style.display = 'none';
                      }}
                    />
                  </div>

                  <div className="flex-1 space-y-1.5 text-center sm:text-right">
                    <div className="text-xs font-bold text-[var(--text-primary)]">
                      تصویر لوگوی کنونی سامانه
                    </div>
                    <p className="text-[11px] text-[var(--text-muted)] leading-relaxed">
                      این لوگو به عنوان آیکون نوار هدر و آیکون نصب وب‌اپلیکیشن (PWA) در صفحه اصلی موبایل استفاده می‌شود.
                    </p>

                    <div className="flex items-center gap-2 flex-wrap justify-center sm:justify-start pt-1">
                      <input
                        type="file"
                        ref={logoInputRef}
                        onChange={handleLogoFileChange}
                        accept="image/png,image/jpeg,image/webp,image/svg+xml"
                        className="hidden"
                      />
                      <button
                        type="button"
                        onClick={() => logoInputRef.current?.click()}
                        className="flex items-center gap-1.5 px-3 py-1.5 text-[11px] font-bold text-[var(--text-primary)] bg-[var(--surface-subtle)] hover:bg-[var(--surface-hover)] rounded-xl border border-[var(--border-inner)] transition cursor-pointer"
                      >
                        <span className="material-symbols-outlined text-[14px] text-indigo-500 dark:text-indigo-400">
                          add_photo_alternate
                        </span>
                        <span>انتخاب فایل تصویر</span>
                      </button>

                      {selectedFile && (
                        <button
                          type="button"
                          onClick={handleUploadLogo}
                          disabled={isUploadingLogo}
                          className="flex items-center gap-1.5 px-3 py-1.5 text-[11px] font-bold text-white bg-emerald-600 hover:bg-emerald-700 rounded-xl transition active:scale-95 cursor-pointer disabled:opacity-50"
                        >
                          <span className="material-symbols-outlined text-[14px]">cloud_upload</span>
                          <span>{isUploadingLogo ? 'در حال آپلود...' : 'آپلود در هاست'}</span>
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={handleResetLogo}
                        disabled={isResettingLogo}
                        className="text-[11px] text-rose-600 dark:text-rose-400 hover:underline px-2 py-1 font-semibold cursor-pointer"
                        title="بازگردانی به لوگوی اصلی اهورایی"
                      >
                        {isResettingLogo ? 'در حال بازگردانی...' : 'بازگردانی پیش‌فرض'}
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: Theme */}
          {activeTab === 'theme' && (
            <div className="space-y-3.5">
              <div>
                <h3 className="text-xs sm:text-sm font-bold text-[var(--text-primary)]">
                  انتخاب پوسته و تم رنگی اپلیکیشن
                </h3>
                <p className="text-[11px] text-[var(--text-muted)] mt-0.5">
                  رنگ و استایل متناسب با سلیقه یا نور محیط خود را انتخاب کنید:
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
                {themeOptions.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => {
                      onThemeChange(t.id);
                      showToast(`تم «${t.name}» فعال شد`, 'success');
                    }}
                    className={`flex items-center justify-between p-3 rounded-2xl border text-right transition-all cursor-pointer ${
                      currentTheme === t.id
                        ? 'border-indigo-500 bg-indigo-50/70 dark:bg-indigo-950/50 ring-1 ring-indigo-500/30'
                        : 'border-[var(--border-inner)] hover:border-indigo-300 dark:hover:border-indigo-700 bg-[var(--surface-subtle)] hover:bg-[var(--surface-hover)]'
                    }`}
                  >
                    <div className="space-y-0.5">
                      <div className="flex items-center gap-1.5 font-bold text-[11px] sm:text-xs text-[var(--text-primary)]">
                        <span>{t.name}</span>
                        {currentTheme === t.id && (
                          <span className="material-symbols-outlined text-[13px] text-indigo-600 dark:text-indigo-300">
                            check_circle
                          </span>
                        )}
                      </div>
                      <div className="text-[10px] text-[var(--text-muted)]">{t.desc}</div>
                    </div>

                    <div className="flex items-center gap-1 shrink-0 mr-2">
                      {t.colors.map((c, i) => (
                        <span
                          key={i}
                          className="w-3.5 h-3.5 rounded-full border border-black/15 dark:border-white/15"
                          style={{ backgroundColor: c }}
                        />
                      ))}
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* TAB 3: Storage & Auto-Expiry */}
          {activeTab === 'storage' && (
            <div className="space-y-4">
              {/* Retention Hours */}
              <div className="bg-[var(--surface-subtle)] border border-[var(--border-inner)] rounded-2xl p-4 space-y-3">
                <div className="flex items-center gap-2">
                  <span className="material-symbols-outlined text-purple-600 dark:text-purple-400 text-[16px]">
                    timer
                  </span>
                  <label className="text-xs font-bold text-[var(--text-primary)]">
                    پاکسازی خودکار فایل‌ها (انقضای خودکار در هاست):
                  </label>
                </div>
                <p className="text-[11px] text-[var(--text-muted)] leading-relaxed">
                  برای اتاق‌های موقت و جلوگیری از پر شدن حجم هاست، فایل‌ها و یادداشت‌ها پس از مدت زمان تعیین شده به طور خودکار حذف می‌شوند.
                </p>

                <div className="grid grid-cols-2 sm:grid-cols-5 gap-1.5 pt-1">
                  {[
                    { label: 'دائمی', value: 0 },
                    { label: '۲۴ ساعت', value: 24 },
                    { label: '۳ روز', value: 72 },
                    { label: '۷ روز', value: 168 },
                    { label: 'روز دلخواه', value: -1 },
                  ].map((opt) => (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => setSelectedHours(opt.value)}
                      className={`px-2.5 py-1.5 rounded-xl text-[11px] font-bold border transition cursor-pointer text-center ${
                        selectedHours === opt.value
                          ? 'bg-purple-600 text-white border-purple-600'
                          : 'bg-[var(--surface-card)] border-[var(--border-inner)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-hover)]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>

                {selectedHours === -1 && (
                  <div className="flex items-center gap-2 bg-[var(--surface-card)] border border-[var(--border-inner)] rounded-xl p-2.5">
                    <span className="text-[11px] font-semibold text-[var(--text-secondary)]">مدت نگهداری (روز):</span>
                    <input
                      type="number"
                      min="1"
                      max="365"
                      value={customDays}
                      onChange={(e) => setCustomDays(e.target.value)}
                      className="w-20 bg-[var(--surface-subtle)] border border-[var(--border-inner)] rounded-lg px-2.5 py-1 text-xs font-mono font-bold text-[var(--text-primary)] focus:outline-none focus:border-purple-500"
                    />
                    <span className="text-[11px] text-[var(--text-muted)]">روز</span>
                  </div>
                )}

                <div className="flex items-center justify-between pt-1">
                  <div className="text-[11px] text-[var(--text-muted)]">
                    وضعیت کنونی: {retentionHours > 0 ? `${toPersianDigits(retentionHours >= 24 ? Math.round(retentionHours / 24) + ' روز' : retentionHours + ' ساعت')}` : 'نگهداری دائمی'}
                  </div>
                  <button
                    type="button"
                    onClick={handleSaveRetention}
                    disabled={isSavingRetention || computedTargetHours === retentionHours}
                    className="bg-purple-600 hover:bg-purple-700 text-white text-[11px] font-bold px-3.5 py-1.5 rounded-xl transition active:scale-95 cursor-pointer disabled:opacity-40"
                  >
                    {isSavingRetention ? 'در حال اعمال...' : 'اعمال روی هاست'}
                  </button>
                </div>
              </div>

              {/* Full ZIP Backup */}
              <div className="bg-[var(--surface-subtle)] border border-[var(--border-inner)] rounded-2xl p-4 space-y-2.5">
                <div className="flex items-center gap-2">
                  <span className="material-symbols-outlined text-indigo-600 dark:text-indigo-400 text-[16px]">
                    folder_zip
                  </span>
                  <label className="text-xs font-bold text-[var(--text-primary)]">
                    پشتیبان‌گیری کامل و خروجی ZIP:
                  </label>
                </div>
                <p className="text-[11px] text-[var(--text-muted)] leading-relaxed">
                  تمام فایل‌ها، پیوندها و یادداشت‌های این اتاق را در یک فایل فشرده با نمایشگر آفلاین HTML دریافت کنید.
                </p>
                <div className="pt-1">
                  <button
                    type="button"
                    onClick={onExportRoom}
                    disabled={isExporting}
                    className="flex items-center gap-2 bg-gradient-to-r from-sky-600 to-indigo-600 hover:from-sky-700 hover:to-indigo-700 text-white text-[11px] font-bold px-4 py-2 rounded-xl transition active:scale-95 cursor-pointer disabled:opacity-50"
                  >
                    <span className="material-symbols-outlined text-[15px]">
                      {isExporting ? 'sync' : 'download'}
                    </span>
                    <span>{isExporting ? 'در حال آماده‌سازی فایل ZIP...' : 'دریافت خروجی فشرده (ZIP)'}</span>
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-4 sm:px-5 py-3 border-t border-[var(--border-inner)] bg-[var(--surface-subtle)] flex items-center justify-between flex-wrap gap-2 text-[11px]">
          <div className="flex items-center gap-1.5 text-[var(--text-muted)]">
            <span>طراحی و توسعه توسط</span>
            <a
              href="https://ahourai.ir"
              target="_blank"
              rel="noopener noreferrer"
              className="font-bold text-sky-600 dark:text-sky-300 hover:underline inline-flex items-center gap-0.5"
            >
              <span>استودیو اهورایی</span>
              <span className="text-rose-500 text-xs">❤️</span>
            </a>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="bg-[var(--surface-card)] hover:bg-[var(--surface-hover)] text-[var(--text-primary)] border border-[var(--border-inner)] font-bold px-3.5 py-1.5 rounded-xl transition cursor-pointer"
          >
            بستن پنجره
          </button>
        </div>
      </div>
    </div>
  );
};
