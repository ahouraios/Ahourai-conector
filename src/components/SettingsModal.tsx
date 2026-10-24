import React, { useState, useRef } from 'react';
import { AppTheme } from '../types';
import { uploadCustomLogo, resetCustomLogo, updateAppName, setRoomRetention, getRoomExportUrl } from '../utils/api';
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
  const [selectedHours, setSelectedHours] = useState<number>(retentionHours || 0);
  const [customDays, setCustomDays] = useState<string>('3');
  const [isSavingRetention, setIsSavingRetention] = useState(false);

  if (!isOpen) return null;

  // Handle App Name Update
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

  // Handle Logo File Selection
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

  // Upload Logo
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

  // Reset Logo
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

  // Save Retention
  const handleSaveRetention = async () => {
    setIsSavingRetention(true);
    try {
      const hoursToSave = selectedHours === -1 ? Math.max(1, (parseInt(customDays, 10) || 1) * 24) : selectedHours;
      const res = await setRoomRetention(roomId, hoursToSave, roomPin);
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
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/60 backdrop-blur-xs overflow-y-auto"
      onClick={onClose}
    >
      <div
        className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl w-full max-w-xl max-h-[92vh] flex flex-col shadow-2xl overflow-hidden transition-all text-right"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 sm:px-6 py-4 border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/70">
          <div className="flex items-center gap-2.5">
            <span className="flex items-center justify-center w-9 h-9 rounded-xl bg-gradient-to-tr from-sky-500 to-indigo-600 text-white shadow-xs">
              <span className="material-symbols-outlined text-xl">settings</span>
            </span>
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                تنظیمات و سفارشی‌سازی سامانه
              </h2>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                شخصی‌سازی نام، لوگو، تم ظاهری و مدیریت فضای هاست
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-xl text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-200/60 dark:hover:bg-slate-800 transition cursor-pointer"
          >
            <span className="material-symbols-outlined text-xl">close</span>
          </button>
        </div>

        {/* Tab Navigation */}
        <div className="flex items-center gap-1.5 px-4 sm:px-6 py-2 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-x-auto scrollbar-none">
          <button
            type="button"
            onClick={() => setActiveTab('general')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition whitespace-nowrap cursor-pointer ${
              activeTab === 'general'
                ? 'bg-indigo-600 text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            <span className="material-symbols-outlined text-sm">badge</span>
            <span>نام و لوگوی برنامه</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('theme')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition whitespace-nowrap cursor-pointer ${
              activeTab === 'theme'
                ? 'bg-indigo-600 text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            <span className="material-symbols-outlined text-sm">palette</span>
            <span>تم و رنگ‌بندی</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('storage')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition whitespace-nowrap cursor-pointer ${
              activeTab === 'storage'
                ? 'bg-indigo-600 text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            <span className="material-symbols-outlined text-sm">auto_delete</span>
            <span>پاکسازی و فضای هاست</span>
          </button>
        </div>

        {/* Tab Contents */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-6">
          {/* TAB 1: General (Name & Logo) */}
          {activeTab === 'general' && (
            <div className="space-y-6">
              {/* Change App Name */}
              <div className="bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700/80 rounded-2xl p-4 sm:p-5 space-y-3">
                <div className="flex items-center gap-2">
                  <span className="material-symbols-outlined text-indigo-600 dark:text-indigo-400 text-lg">
                    edit
                  </span>
                  <label className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white">
                    نام اختصاصی اپلیکیشن:
                  </label>
                </div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
                  می‌توانید عنوان برنامه را به نام شرکت، تیم یا برند اختصاصی خود تغییر دهید. این نام در تمام دستگاه‌ها نمایش داده خواهد شد.
                </p>
                <form onSubmit={handleSaveAppName} className="flex items-center gap-2">
                  <input
                    type="text"
                    value={editingAppName}
                    onChange={(e) => setEditingAppName(e.target.value)}
                    placeholder="مثال: رابط اهورایی یا پیوند سازمانی"
                    className="flex-1 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl px-3.5 py-2 text-xs sm:text-sm text-slate-900 dark:text-white focus:outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/10 font-bold"
                  />
                  <button
                    type="submit"
                    disabled={isSavingName || !editingAppName.trim() || editingAppName.trim() === appName}
                    className="bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold px-4 py-2 rounded-xl transition shadow-xs active:scale-95 cursor-pointer disabled:opacity-40 disabled:pointer-events-none shrink-0"
                  >
                    {isSavingName ? 'در حال ذخیره...' : 'ذخیره نام'}
                  </button>
                </form>
              </div>

              {/* Upload Custom Logo to Host */}
              <div className="bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700/80 rounded-2xl p-4 sm:p-5 space-y-4">
                <div className="flex items-center gap-2">
                  <span className="material-symbols-outlined text-indigo-600 dark:text-indigo-400 text-lg">
                    image
                  </span>
                  <label className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white">
                    لوگو و آیکون اپلیکیشن (ذخیره مستقیم در هاست):
                  </label>
                </div>

                <div className="flex flex-col sm:flex-row items-center gap-4 bg-white dark:bg-slate-900 p-4 rounded-xl border border-slate-200 dark:border-slate-700">
                  <div className="w-20 h-20 rounded-2xl border-2 border-dashed border-indigo-300 dark:border-indigo-500/50 flex items-center justify-center p-2 bg-slate-50 dark:bg-slate-800 shrink-0 overflow-hidden shadow-inner">
                    <img
                      src={previewUrl || logoUrl}
                      alt="لوگوی فعال"
                      className="max-h-full max-w-full object-contain"
                      onError={(e) => {
                        (e.target as HTMLElement).style.display = 'none';
                      }}
                    />
                  </div>

                  <div className="flex-1 space-y-2 text-center sm:text-right">
                    <div className="text-xs font-bold text-slate-800 dark:text-slate-200">
                      تصویر لوگوی کنونی سامانه
                    </div>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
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
                        className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-xl border border-slate-200 dark:border-slate-700 transition cursor-pointer"
                      >
                        <span className="material-symbols-outlined text-sm text-indigo-500">add_photo_alternate</span>
                        <span>انتخاب فایل تصویر</span>
                      </button>

                      {selectedFile && (
                        <button
                          type="button"
                          onClick={handleUploadLogo}
                          disabled={isUploadingLogo}
                          className="flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 rounded-xl transition shadow-xs active:scale-95 cursor-pointer disabled:opacity-50"
                        >
                          <span className="material-symbols-outlined text-sm">cloud_upload</span>
                          <span>{isUploadingLogo ? 'در حال آپلود...' : 'آپلود در هاست'}</span>
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={handleResetLogo}
                        disabled={isResettingLogo}
                        className="text-xs text-rose-600 dark:text-rose-400 hover:underline px-2 py-1 font-semibold cursor-pointer"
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

          {/* TAB 2: Theme & Appearance */}
          {activeTab === 'theme' && (
            <div className="space-y-4">
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  انتخاب پوسته و تم رنگی اپلیکیشن
                </h3>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                  رنگ و استایل متناسب با سلیقه یا نور محیط خود را انتخاب کنید:
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                {themeOptions.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => {
                      onThemeChange(t.id);
                      showToast(`تم «${t.name}» فعال شد`, 'success');
                    }}
                    className={`flex items-center justify-between p-3.5 rounded-2xl border text-right transition-all cursor-pointer ${
                      currentTheme === t.id
                        ? 'border-indigo-600 bg-indigo-50/60 dark:bg-indigo-950/40 ring-2 ring-indigo-500/20 shadow-xs'
                        : 'border-slate-200 dark:border-slate-800 hover:border-indigo-300 dark:hover:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800/60'
                    }`}
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-1.5 font-bold text-xs text-slate-900 dark:text-white">
                        <span>{t.name}</span>
                        {currentTheme === t.id && (
                          <span className="material-symbols-outlined text-xs text-indigo-600 dark:text-indigo-400">
                            check_circle
                          </span>
                        )}
                      </div>
                      <div className="text-[10px] text-slate-500 dark:text-slate-400">{t.desc}</div>
                    </div>

                    {/* Color Swatches */}
                    <div className="flex items-center gap-1 shrink-0 mr-2">
                      {t.colors.map((c, i) => (
                        <span
                          key={i}
                          className="w-4 h-4 rounded-full border border-black/10 dark:border-white/10 shadow-2xs"
                          style={{ backgroundColor: c }}
                        />
                      ))}
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* TAB 3: Room Storage & Auto-Expiry */}
          {activeTab === 'storage' && (
            <div className="space-y-5">
              {/* Retention Hours */}
              <div className="bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700/80 rounded-2xl p-4 sm:p-5 space-y-3">
                <div className="flex items-center gap-2">
                  <span className="material-symbols-outlined text-purple-600 dark:text-purple-400 text-lg">
                    timer
                  </span>
                  <label className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white">
                    پاکسازی خودکار فایل‌ها (انقضای خودکار در هاست):
                  </label>
                </div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
                  برای اتاق‌های موقت و جلوگیری از پر شدن حجم هاست، فایل‌ها و یادداشت‌ها پس از مدت زمان تعیین شده به طور خودکار حذف می‌شوند.
                </p>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1">
                  {[
                    { label: 'بدون انقضا (دائمی)', value: 0 },
                    { label: '۲۴ ساعت', value: 24 },
                    { label: '۳ روز', value: 72 },
                    { label: '۷ روز', value: 168 },
                  ].map((opt) => (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => setSelectedHours(opt.value)}
                      className={`px-3 py-2 rounded-xl text-xs font-bold border transition cursor-pointer text-center ${
                        selectedHours === opt.value
                          ? 'bg-purple-600 text-white border-purple-600 shadow-xs'
                          : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>

                <div className="flex items-center justify-between pt-2">
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">
                    وضعیت کنونی: {retentionHours > 0 ? `${toPersianDigits(retentionHours >= 24 ? Math.round(retentionHours / 24) + ' روز' : retentionHours + ' ساعت')}` : 'نگهداری دائمی'}
                  </div>
                  <button
                    type="button"
                    onClick={handleSaveRetention}
                    disabled={isSavingRetention || selectedHours === retentionHours}
                    className="bg-purple-600 hover:bg-purple-700 text-white text-xs font-bold px-4 py-2 rounded-xl transition shadow-xs active:scale-95 cursor-pointer disabled:opacity-40"
                  >
                    {isSavingRetention ? 'در حال اعمال...' : 'اعمال روی هاست'}
                  </button>
                </div>
              </div>

              {/* Full ZIP Backup */}
              <div className="bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700/80 rounded-2xl p-4 sm:p-5 space-y-3">
                <div className="flex items-center gap-2">
                  <span className="material-symbols-outlined text-indigo-600 dark:text-indigo-400 text-lg">
                    folder_zip
                  </span>
                  <label className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white">
                    پشتیبان‌گیری کامل و خروجی ZIP:
                  </label>
                </div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
                  تمام فایل‌ها، پیوندها و یادداشت‌های این اتاق را در یک فایل فشرده با نمایشگر آفلاین HTML دریافت کنید.
                </p>
                <div className="pt-1">
                  <button
                    type="button"
                    onClick={onExportRoom}
                    disabled={isExporting}
                    className="flex items-center gap-2 bg-gradient-to-r from-sky-600 to-indigo-600 hover:from-sky-700 hover:to-indigo-700 text-white text-xs font-bold px-4 py-2.5 rounded-xl transition shadow-xs active:scale-95 cursor-pointer disabled:opacity-50"
                  >
                    <span className="material-symbols-outlined text-base">
                      {isExporting ? 'sync' : 'download'}
                    </span>
                    <span>{isExporting ? 'در حال آماده‌سازی فایل ZIP...' : 'دریافت خروجی فشرده (ZIP)'}</span>
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer with Ahourai Studio Credit & Close */}
        <div className="px-5 sm:px-6 py-3.5 border-t border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/70 flex items-center justify-between flex-wrap gap-2 text-xs">
          <div className="flex items-center gap-1.5 text-slate-500 dark:text-slate-400">
            <span>طراحی و توسعه توسط</span>
            <a
              href="https://ahourai.ir"
              target="_blank"
              rel="noopener noreferrer"
              className="font-bold text-sky-600 dark:text-sky-400 hover:underline inline-flex items-center gap-0.5"
            >
              <span>استودیو اهورایی</span>
              <span className="text-rose-500 text-xs">❤️</span>
            </a>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="bg-slate-200 dark:bg-slate-800 hover:bg-slate-300 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 font-bold px-4 py-2 rounded-xl transition cursor-pointer"
          >
            بستن پنجره
          </button>
        </div>
      </div>
    </div>
  );
};
