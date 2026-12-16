import { useState, useEffect, useCallback, useRef } from 'react';
import { Header } from './components/Header';
import { SideNav } from './components/SideNav';
import { QuickInput } from './components/QuickInput';
import { CategoryTabs } from './components/CategoryTabs';
import { CategoryManagerModal } from './components/CategoryManagerModal';
import { ItemCard } from './components/ItemCard';
import { EmptyState } from './components/EmptyState';
import { FeedSkeleton } from './components/SkeletonLoader';
import { QRCodeModal } from './components/QRCodeModal';
import { RoomSelectorModal } from './components/RoomSelectorModal';
import { RoomLockModal } from './components/RoomLockModal';
import { RoomUnlockScreen } from './components/RoomUnlockScreen';
import { FilePreviewModal } from './components/FilePreviewModal';
import { ConfirmationModal } from './components/ConfirmationModal';
import { ShareTargetModal } from './components/ShareTargetModal';
import { LogoManagerModal } from './components/LogoManagerModal';
import { RoomRetentionModal } from './components/RoomRetentionModal';
import { SettingsModal } from './components/SettingsModal';
import { BatchActionBar } from './components/BatchActionBar';
import { SharedItem, Category, FilterType, AppTheme } from './types';
import {
  fetchRoomState,
  createItem,
  updateRoomItem,
  uploadFilesWithProgress,
  deleteRoomItem,
  clearRoomItems,
  updateRoomCategories,
  batchDeleteRoomItems,
  batchChangeItemCategory,
  subscribeToRoom,
  downloadRoomBackup,
} from './utils/api';
import { playNotificationSound, playSuccessSound } from './utils/audio';
import { isMobileDevice, toPersianDigits } from './utils/helpers';

export function App() {
  // Room state
  const [roomId, setRoomId] = useState<string>(() => {
    if (typeof window !== 'undefined') {
      const urlParams = new URLSearchParams(window.location.search);
      const r = urlParams.get('room');
      if (r) return r.trim().toLowerCase().replace(/[^a-zA-Z0-9_-]/g, '') || '1000';
    }
    return '1000';
  });

  // Room Lock & Security State
  const [isLocked, setIsLocked] = useState(false);
  const [isUnlocked, setIsUnlocked] = useState(true);
  const [roomPin, setRoomPin] = useState<string>(() => {
    if (typeof window !== 'undefined') {
      const urlParams = new URLSearchParams(window.location.search);
      const r = urlParams.get('room') || '1000';
      return sessionStorage.getItem(`ahourai_pin_${r}`) || '';
    }
    return '';
  });

  // Room Auto-Expiry / Retention
  const [retentionHours, setRetentionHours] = useState<number>(0);

  // App Data
  const [items, setItems] = useState<SharedItem[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [isConnected, setIsConnected] = useState(true);
  const [isLoading, setIsLoading] = useState(true);

  // Custom Logo Url State
  const [logoUrl, setLogoUrl] = useState<string>(`/api/app-icon?t=${Date.now()}`);

  // Application Name State (Persisted)
  const [appName, setAppName] = useState<string>(() => {
    if (typeof window !== 'undefined') {
      return localStorage.getItem('ahourai_app_name') || 'رابط اهورایی';
    }
    return 'رابط اهورایی';
  });

  // App Theme State (ocean, gold, emerald, dark, minimal)
  const [currentTheme, setCurrentTheme] = useState<AppTheme>(() => {
    if (typeof window !== 'undefined') {
      return (localStorage.getItem('ahourai_theme') as AppTheme) || 'ocean';
    }
    return 'ocean';
  });

  // Temporary Room State
  const [isTemporary, setIsTemporary] = useState(false);
  const [expiresAt, setExpiresAt] = useState<number | undefined>(undefined);

  // Filters & Search
  const [selectedCategoryId, setSelectedCategoryId] = useState<string | null>(null);
  const [typeFilter, setTypeFilter] = useState<FilterType>('all');
  const [searchQuery, setSearchQuery] = useState('');

  // Multi-select / Batch Actions
  const [selectedItemIds, setSelectedItemIds] = useState<string[]>([]);
  const [isBatchOperating, setIsBatchOperating] = useState(false);
  const [isBatchDeleteConfirmOpen, setIsBatchDeleteConfirmOpen] = useState(false);

  // Export State
  const [isExporting, setIsExporting] = useState(false);

  // Upload Progress
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);

  // Modals
  const [isSettingsModalOpen, setIsSettingsModalOpen] = useState(false);
  const [isQRModalOpen, setIsQRModalOpen] = useState(false);
  const [isRoomModalOpen, setIsRoomModalOpen] = useState(false);
  const [isRoomLockModalOpen, setIsRoomLockModalOpen] = useState(false);
  const [isCategoryModalOpen, setIsCategoryModalOpen] = useState(false);
  const [isClearConfirmOpen, setIsClearConfirmOpen] = useState(false);
  const [isShareModalOpen, setIsShareModalOpen] = useState(false);
  const [isLogoModalOpen, setIsLogoModalOpen] = useState(false);
  const [isRetentionModalOpen, setIsRetentionModalOpen] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [previewFile, setPreviewFile] = useState<{
    url: string;
    name: string;
    mime?: string;
  } | null>(null);

  // Toast
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);

  const fileInputHiddenRef = useRef<HTMLInputElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  // Keyboard shortcut: Ctrl+K or / to quickly jump to search input
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (
        (e.key === 'k' && (e.ctrlKey || e.metaKey)) ||
        (e.key === '/' && !['INPUT', 'TEXTAREA'].includes((e.target as HTMLElement)?.tagName))
      ) {
        e.preventDefault();
        searchInputRef.current?.focus();
        searchInputRef.current?.select();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const showToast = (message: string, type: 'success' | 'error' = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3500);
  };

  // Detect incoming share from mobile share-target action
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const currentUrl = new URL(window.location.href);
      const sharedParam = currentUrl.searchParams.get('shared');
      if (sharedParam) {
        const count = parseInt(sharedParam, 10) || 1;
        showToast(`فایل‌های ارسالی از فایل‌منیجر گوشی (${toPersianDigits(count)} مورد) با موفقیت دریافت شدند!`, 'success');
        playSuccessSound();
        currentUrl.searchParams.delete('shared');
        window.history.replaceState({}, '', currentUrl.toString());
      }
    }
  }, []);

  // Sync roomId in browser URL and cookie (for Web Share Target routing)
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const currentUrl = new URL(window.location.href);
      if (currentUrl.searchParams.get('room') !== roomId) {
        currentUrl.searchParams.set('room', roomId);
        window.history.replaceState({}, '', currentUrl.toString());
      }
      try {
        document.cookie = `ahourai_room=${encodeURIComponent(roomId)}; path=/; max-age=31536000; SameSite=Lax`;
      } catch {}
    }
  }, [roomId]);

  // Apply and sync Theme
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', currentTheme);
    document.documentElement.classList.toggle('dark', currentTheme === 'dark');
  }, [currentTheme]);

  const handleThemeChange = (newTheme: AppTheme) => {
    setCurrentTheme(newTheme);
    localStorage.setItem('ahourai_theme', newTheme);
    document.documentElement.setAttribute('data-theme', newTheme);
    document.documentElement.classList.toggle('dark', newTheme === 'dark');
  };

  // Sync initial App Name and Info from server
  useEffect(() => {
    fetch('/api/settings/app-info')
      .then((res) => res.json())
      .then((data) => {
        if (data.appName) {
          setAppName(data.appName);
          localStorage.setItem('ahourai_app_name', data.appName);
          document.title = data.appName;
        }
      })
      .catch(() => {});
  }, []);

  const handleAppNameChange = (newName: string) => {
    setAppName(newName);
    localStorage.setItem('ahourai_app_name', newName);
    document.title = newName;
  };

  // Load Room Data from API
  const loadRoom = useCallback(async (targetRoom: string, targetPin?: string) => {
    setIsLoading(true);
    try {
      const res = await fetchRoomState(targetRoom, targetPin);
      if (res.isExpired) {
        showToast('زمان این اتاق موقت به پایان رسیده و اطلاعات آن پاکسازی شد', 'error');
        setRoomId('1000');
        return;
      }
      setIsLocked(Boolean(res.isLocked));
      setIsUnlocked(Boolean(res.isUnlocked));
      setIsTemporary(Boolean(res.isTemporary));
      setExpiresAt(res.expiresAt);
      setCategories(res.categories || []);
      setItems(res.items || []);
      setRetentionHours(res.retentionHours || 0);
      setIsConnected(true);
    } catch (err: any) {
      console.error('Failed to load room:', err);
      setIsConnected(false);
      const msg = err?.message && !err.message.includes('Failed to fetch') 
        ? err.message 
        : 'در حال برقراری ارتباط با سرور...';
      showToast(msg, 'error');
    } finally {
      setIsLoading(false);
    }
  }, []);

  // Initial and Room Switch Loading
  useEffect(() => {
    loadRoom(roomId, roomPin);
    setSelectedItemIds([]);
  }, [roomId, loadRoom, roomPin]);

  // Server-Sent Events (SSE) Real-Time Subscription
  useEffect(() => {
    const unsub = subscribeToRoom(roomId, {
      onItemAdded: (data) => {
        setItems((prev) => {
          if (prev.some((it) => it.id === data.id)) return prev;
          return [data, ...prev];
        });
        playNotificationSound();
      },
      onItemUpdated: (updatedItem) => {
        setItems((prev) =>
          prev.map((it) => (it.id === updatedItem.id ? updatedItem : it))
        );
      },
      onRoomExpired: (data) => {
        showToast(data.message || 'زمان این اتاق موقت به پایان رسید و پاکسازی شد', 'error');
        setRoomId('1000');
      },
      onItemDeleted: (id) => {
        setItems((prev) => prev.filter((it) => it.id !== id));
        setSelectedItemIds((prev) => prev.filter((i) => i !== id));
      },
      onItemsBatchDeleted: (deletedIds) => {
        setItems((prev) => prev.filter((it) => !deletedIds.includes(it.id)));
        setSelectedItemIds((prev) => prev.filter((i) => !deletedIds.includes(i)));
      },
      onItemsBatchUpdated: (ids, categoryId) => {
        setItems((prev) =>
          prev.map((it) =>
            ids.includes(it.id) ? { ...it, categoryId: categoryId || undefined } : it
          )
        );
      },
      onItemsCleared: () => {
        setItems([]);
        setSelectedItemIds([]);
      },
      onCategoriesUpdated: (cats) => {
        setCategories(cats);
      },
      onRetentionChanged: (hours) => {
        setRetentionHours(hours);
      },
      onItemsPurged: (count) => {
        loadRoom(roomId, roomPin);
        showToast(`پاکسازی خودکار: ${toPersianDigits(count)} مورد منقضی شده از هاست حذف شدند.`, 'success');
      },
      onLockChanged: (locked) => {
        setIsLocked(locked);
        if (locked) {
          const currentCachedPin = sessionStorage.getItem(`ahourai_pin_${roomId}`);
          if (currentCachedPin) {
            loadRoom(roomId, currentCachedPin);
          } else {
            setIsUnlocked(false);
          }
        } else {
          setIsUnlocked(true);
        }
      },
      onStatusChange: (connected) => {
        setIsConnected(connected);
      },
    });

    return () => {
      unsub();
    };
  }, [roomId, loadRoom, roomPin]);

  // Send Text Item
  const handleSendText = async (text: string, categoryId?: string) => {
    try {
      const device = isMobileDevice() ? 'mobile' : 'desktop';
      const isUrl = /^https?:\/\//i.test(text.trim());
      const type = isUrl ? 'link' : 'text';

      const res = await createItem(
        roomId,
        {
          type,
          content: text.trim(),
          categoryId,
          senderDevice: device,
        },
        roomPin
      );

      if (res.item) {
        setItems((prev) => {
          if (prev.some((it) => it.id === res.item.id)) return prev;
          return [res.item, ...prev];
        });
        playSuccessSound();
        showToast(isUrl ? 'پیوند وب با موفقیت ثبت شد' : 'یادداشت با موفقیت ثبت شد', 'success');
      }
    } catch (err: any) {
      console.error(err);
      showToast(err.message || 'خطا در ثبت اطلاعات', 'error');
    }
  };

  // Send Files
  const handleSendFiles = async (files: File[], categoryId?: string, note?: string) => {
    if (!files.length) return;
    setIsUploading(true);
    setUploadProgress(0);

    try {
      const device = isMobileDevice() ? 'mobile' : 'desktop';
      const res = await uploadFilesWithProgress(
        roomId,
        files,
        {
          categoryId,
          senderDevice: device,
          content: note,
        },
        (percent) => setUploadProgress(percent),
        roomPin
      );

      if (res.items && res.items.length > 0) {
        setItems((prev) => {
          const newItems = res.items.filter((newItem) => !prev.some((it) => it.id === newItem.id));
          return [...newItems, ...prev];
        });
        playSuccessSound();
        const countPersian = toPersianDigits(res.items.length);
        showToast(`${countPersian} فایل با موفقیت در فضای هاست ذخیره شد`, 'success');
      }
    } catch (err: any) {
      console.error(err);
      showToast(err.message || 'خطا در ارسال و ذخیره فایل‌ها در هاست', 'error');
    } finally {
      setIsUploading(false);
      setUploadProgress(0);
    }
  };

  // Delete Single Item
  const handleDeleteItem = async (id: string) => {
    try {
      setItems((prev) => prev.filter((it) => it.id !== id));
      setSelectedItemIds((prev) => prev.filter((i) => i !== id));
      await deleteRoomItem(roomId, id, roomPin);
      showToast('مورد با موفقیت حذف شد', 'success');
    } catch (err: any) {
      console.error(err);
      showToast('خطا در حذف مورد از سرور', 'error');
      loadRoom(roomId, roomPin);
    }
  };

  // Clear All Items in Room
  const handleClearAll = async () => {
    try {
      await clearRoomItems(roomId, roomPin);
      setItems([]);
      setSelectedItemIds([]);
      setIsClearConfirmOpen(false);
      showToast('تمام محتویات این اتاق از هاست پاک شد', 'success');
    } catch (err: any) {
      console.error(err);
      showToast('خطا در پاکسازی اتاق', 'error');
    }
  };

  // Multi-Select / Batch Handlers
  const handleToggleSelect = (id: string) => {
    setSelectedItemIds((prev) =>
      prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id]
    );
  };

  const handleSelectAll = () => {
    setSelectedItemIds(filteredItems.map((it) => it.id));
  };

  const handleClearSelection = () => {
    setSelectedItemIds([]);
  };

  const handleExecuteBatchDelete = async () => {
    if (selectedItemIds.length === 0) return;
    setIsBatchOperating(true);
    try {
      const res = await batchDeleteRoomItems(roomId, selectedItemIds, roomPin);
      setItems((prev) => prev.filter((it) => !selectedItemIds.includes(it.id)));
      setSelectedItemIds([]);
      setIsBatchDeleteConfirmOpen(false);
      showToast(res.message, 'success');
    } catch (err: any) {
      showToast(err.message || 'خطا در حذف دسته‌جمعی موارد', 'error');
    } finally {
      setIsBatchOperating(false);
    }
  };

  const handleBatchChangeCategory = async (categoryId: string | null) => {
    if (selectedItemIds.length === 0) return;
    setIsBatchOperating(true);
    try {
      const res = await batchChangeItemCategory(roomId, selectedItemIds, categoryId, roomPin);
      setItems((prev) =>
        prev.map((it) =>
          selectedItemIds.includes(it.id)
            ? { ...it, categoryId: categoryId || undefined }
            : it
        )
      );
      setSelectedItemIds([]);
      showToast(res.message, 'success');
    } catch (err: any) {
      showToast(err.message || 'خطا در تغییر دسته‌بندی موارد', 'error');
    } finally {
      setIsBatchOperating(false);
    }
  };

  // Save Categories
  const handleSaveCategories = async (newCats: Category[]) => {
    try {
      const updated = await updateRoomCategories(roomId, newCats, roomPin);
      setCategories(updated);
      showToast('دسته‌بندی‌های اتاق با موفقیت ذخیره شدند', 'success');
    } catch (err: any) {
      console.error(err);
      showToast('خطا در ذخیره دسته‌بندی‌ها', 'error');
    }
  };

  // Update an existing item (edit text note, file name, caption, or category)
  const handleUpdateItem = async (
    itemId: string,
    updates: { content?: string; fileName?: string; categoryId?: string }
  ) => {
    try {
      const res = await updateRoomItem(roomId, itemId, updates, roomPin);
      if (res.success) {
        setItems((prev) =>
          prev.map((it) => (it.id === itemId ? res.item : it))
        );
        showToast('تغییرات با موفقیت در هاست ذخیره شد', 'success');
      }
    } catch (err: any) {
      showToast(err.message || 'خطا در ویرایش مورد', 'error');
      throw err;
    }
  };

  // Switch Room
  const handleSwitchRoom = (newRoom: string, pin?: string) => {
    const norm = newRoom.trim().toLowerCase().replace(/[^a-zA-Z0-9_-]/g, '') || '1000';
    setRoomId(norm);
    if (pin) {
      setRoomPin(pin);
      sessionStorage.setItem(`ahourai_pin_${norm}`, pin);
    } else {
      const cachedPin = sessionStorage.getItem(`ahourai_pin_${norm}`) || '';
      setRoomPin(cachedPin);
    }
    setSelectedCategoryId(null);
    setSearchQuery('');
    setSelectedItemIds([]);
  };

  // Lock status update from modal
  const handleLockUpdated = (locked: boolean, pin?: string) => {
    setIsLocked(locked);
    if (locked && pin) {
      setRoomPin(pin);
      sessionStorage.setItem(`ahourai_pin_${roomId}`, pin);
      setIsUnlocked(true);
    } else if (!locked) {
      setRoomPin('');
      sessionStorage.removeItem(`ahourai_pin_${roomId}`);
      setIsUnlocked(true);
    }
  };

  // Unlocked successfully from lock screen
  const handleUnlocked = (pin: string) => {
    setRoomPin(pin);
    sessionStorage.setItem(`ahourai_pin_${roomId}`, pin);
    loadRoom(roomId, pin);
    showToast('اتاق با موفقیت بازگشایی شد', 'success');
  };

  // Bulk Export room content as ZIP
  const handleExportRoom = async () => {
    setIsExporting(true);
    try {
      await downloadRoomBackup(roomId, roomPin);
      showToast('آرشیو کامل اتاق آماده و دریافت شد', 'success');
    } catch (err: any) {
      console.error('Export error:', err);
      showToast(err.message || 'خطا در تهیه خروجی اتاق', 'error');
    } finally {
      setIsExporting(false);
    }
  };

  // Logo update handler
  const handleLogoUpdated = (newUrl: string | null) => {
    const effective = newUrl || `/api/app-icon?t=${Date.now()}`;
    setLogoUrl(effective);
    // Update favicon dynamically
    const link: HTMLLinkElement | null = document.querySelector("link[rel*='icon']");
    if (link) {
      link.href = effective;
    }
  };

  // Filter and Search items
  const filteredItems = items.filter((item) => {
    if (selectedCategoryId && item.categoryId !== selectedCategoryId) {
      return false;
    }
    if (typeFilter !== 'all') {
      if (typeFilter === 'image') {
        const mime = (item.fileMime || '').toLowerCase();
        const name = (item.fileName || '').toLowerCase();
        const isImg =
          item.type === 'file' &&
          (mime.startsWith('image/') || /\.(png|jpg|jpeg|svg|webp|gif)$/i.test(name));
        if (!isImg) return false;
      } else if (item.type !== typeFilter) {
        return false;
      }
    }
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      const contentMatch = (item.content || '').toLowerCase().includes(q);
      const nameMatch = (item.fileName || '').toLowerCase().includes(q);
      const cat = categories.find((c) => c.id === item.categoryId);
      const catMatch = cat ? cat.name.toLowerCase().includes(q) : false;
      if (!contentMatch && !nameMatch && !catMatch) return false;
    }
    return true;
  });

  // Category counts
  const itemCounts: Record<string, number> = {};
  items.forEach((it) => {
    if (it.categoryId) {
      itemCounts[it.categoryId] = (itemCounts[it.categoryId] || 0) + 1;
    }
  });

  return (
    <div className="min-h-screen flex-1 grow flex flex-col bg-[var(--canvas-bg)] text-[var(--text-primary)] font-sans antialiased selection:bg-indigo-500 selection:text-white max-w-full overflow-x-hidden w-full transition-colors duration-200">
      {/* Hidden File Input for Mobile floating button */}
      <input
        type="file"
        ref={fileInputHiddenRef}
        onChange={(e) => {
          if (e.target.files && e.target.files.length > 0) {
            handleSendFiles(Array.from(e.target.files), selectedCategoryId || undefined);
            e.target.value = '';
          }
        }}
        multiple
        className="hidden"
      />

      {/* Main Top Header */}
      <Header
        roomId={roomId}
        appName={appName}
        isConnected={isConnected}
        itemCount={items.length}
        isLocked={isLocked}
        isUnlocked={isUnlocked}
        isTemporary={isTemporary}
        expiresAt={expiresAt}
        logoUrl={logoUrl}
        onOpenQR={() => setIsQRModalOpen(true)}
        onOpenRoomSelector={() => setIsRoomModalOpen(true)}
        onOpenRoomLock={() => setIsRoomLockModalOpen(true)}
        onOpenSettings={() => setIsSettingsModalOpen(true)}
        onClearAll={() => setIsClearConfirmOpen(true)}
        onOpenMobileMenu={() => setIsMobileMenuOpen(true)}
      />

      {/* Main Content Layout - Flex-grow-1 and flex-col on mobile, flex-row on desktop */}
      <div className="flex-1 grow flex flex-col lg:flex-row w-full max-w-[1340px] mx-auto px-2.5 sm:px-6 py-4 sm:py-6 gap-6 min-w-0 max-w-full overflow-x-hidden">
        {/* Right Desktop Sidebar & Mobile Drawer: Categories & Stats */}
        <SideNav
          categories={categories}
          selectedCategoryId={selectedCategoryId}
          onSelectCategory={setSelectedCategoryId}
          onOpenManager={() => setIsCategoryModalOpen(true)}
          onTriggerFileUpload={() => fileInputHiddenRef.current?.click()}
          onOpenRoomSelector={() => setIsRoomModalOpen(true)}
          onOpenRoomLock={() => setIsRoomLockModalOpen(true)}
          isLocked={isLocked}
          roomId={roomId}
          items={items}
          isLoading={isLoading}
          isExporting={isExporting}
          onExportRoom={handleExportRoom}
          isMobileOpen={isMobileMenuOpen}
          onCloseMobile={() => setIsMobileMenuOpen(false)}
        />

        {/* Center / Left Feed & Inputs */}
        <main className="flex-1 flex flex-col gap-4 min-w-0">
          {/* Locked Room PIN Verification Screen */}
          {isLocked && !isUnlocked ? (
            <RoomUnlockScreen
              roomId={roomId}
              onUnlocked={handleUnlocked}
              onSwitchRoom={() => setIsRoomModalOpen(true)}
              showToast={showToast}
            />
          ) : (
            <>
              {/* Quick Input Box */}
              <QuickInput
                categories={categories}
                selectedCategoryId={selectedCategoryId}
                onSendText={(content, _type, catId) => handleSendText(content, catId)}
                onSendFiles={handleSendFiles}
                isUploading={isUploading}
                uploadProgress={uploadProgress}
              />

              {/* Categories Horizontal Tabs (Mobile & Quick access) */}
              <div className="lg:hidden flex flex-col gap-2">
                <CategoryTabs
                  categories={categories}
                  selectedCategoryId={selectedCategoryId}
                  onSelectCategory={setSelectedCategoryId}
                  onOpenManager={() => setIsCategoryModalOpen(true)}
                  totalCount={items.length}
                  itemCounts={itemCounts}
                  isLoading={isLoading}
                />
              </div>

              {/* Search & Filter Bar */}
              <section className="flex flex-col sm:flex-row items-center justify-between gap-2.5 bg-[var(--surface-card)] p-2.5 sm:p-3 rounded-2xl border border-[var(--border-subtle)] shadow-2xs">
                {/* Search Input Box */}
                <div className="flex-1 grow flex flex-col justify-center bg-[var(--surface-subtle)] border border-[var(--border-inner)] rounded-xl px-3 py-1.5 w-full sm:min-w-[280px] min-w-0 focus-within:border-indigo-500 focus-within:bg-[var(--surface-card)] focus-within:ring-2 focus-within:ring-indigo-500/15 transition-all">
                  <div className="flex items-center gap-2 w-full">
                    <span className="material-symbols-outlined text-[14px] text-[var(--text-muted)] shrink-0">
                      search
                    </span>
                    <input
                      ref={searchInputRef}
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="جستجو در این اتاق (متن، فایل، دسته‌بندی)..."
                      className="bg-transparent border-none outline-none w-full text-[11px] sm:text-xs text-[var(--text-primary)] placeholder-[var(--text-muted)] p-0 font-medium"
                    />
                    {searchQuery ? (
                      <div className="flex items-center gap-1.5 shrink-0">
                        <span className="text-[10px] bg-indigo-100 dark:bg-indigo-950/70 text-indigo-700 dark:text-indigo-200 border border-indigo-200/80 dark:border-indigo-800 px-1.5 py-0.5 rounded-md font-mono font-bold">
                          {toPersianDigits(filteredItems.length)} نتیجه
                        </span>
                        <button
                          onClick={() => setSearchQuery('')}
                          className="text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer flex items-center"
                          title="پاک کردن جستجو"
                        >
                          <span className="material-symbols-outlined text-[14px]">close</span>
                        </button>
                      </div>
                    ) : (
                      <kbd className="hidden sm:inline-block text-[10px] font-mono font-semibold text-[var(--text-muted)] bg-[var(--surface-card)] border border-[var(--border-inner)] px-1.5 py-0.5 rounded">
                        /
                      </kbd>
                    )}
                  </div>
                </div>

                {/* Type Filter Tabs & Batch Select Action */}
                <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 scrollbar-none w-full sm:w-auto">
                  {(
                    [
                      { id: 'all', label: 'همه', icon: 'apps' },
                      { id: 'text', label: 'متن‌ها', icon: 'notes' },
                      { id: 'link', label: 'لینک‌ها', icon: 'link' },
                      { id: 'image', label: 'تصاویر', icon: 'image' },
                      { id: 'file', label: 'فایل‌ها', icon: 'draft' },
                    ] as const
                  ).map((tf) => (
                    <button
                      key={tf.id}
                      onClick={() => setTypeFilter(tf.id)}
                      className={`shrink-0 flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-[11px] font-bold transition cursor-pointer border ${
                        typeFilter === tf.id
                          ? 'bg-indigo-600 text-white border-indigo-600 shadow-2xs'
                          : 'bg-[var(--surface-subtle)] text-[var(--text-secondary)] border-[var(--border-inner)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-hover)]'
                      }`}
                    >
                      <span className="material-symbols-outlined text-[13px]">{tf.icon}</span>
                      <span>{tf.label}</span>
                    </button>
                  ))}

                  {/* Batch Select Quick Toggle */}
                  {items.length > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        if (selectedItemIds.length > 0) {
                          setSelectedItemIds([]);
                        } else {
                          setSelectedItemIds(filteredItems.slice(0, 5).map((it) => it.id));
                        }
                      }}
                      className={`shrink-0 flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-[11px] font-bold border transition cursor-pointer ${
                        selectedItemIds.length > 0
                          ? 'bg-indigo-50 dark:bg-indigo-950/70 text-indigo-700 dark:text-indigo-200 border-indigo-300 dark:border-indigo-700'
                          : 'bg-[var(--surface-subtle)] text-[var(--text-secondary)] border-[var(--border-inner)] hover:bg-[var(--surface-hover)] hover:text-[var(--text-primary)]'
                      }`}
                      title="انتخاب چندگانه برای حذف یا جابجایی دسته‌جمعی"
                    >
                      <span className="material-symbols-outlined text-[13px] text-indigo-500 dark:text-indigo-400">checklist</span>
                      <span>
                        {selectedItemIds.length > 0
                          ? `${toPersianDigits(selectedItemIds.length)} انتخاب شد`
                          : 'انتخاب گروهی'}
                      </span>
                    </button>
                  )}
                </div>
              </section>

              {/* Items Feed List */}
              <section className="flex flex-col gap-3 pb-24">
                {isLoading ? (
                  <FeedSkeleton count={3} />
                ) : items.length === 0 ? (
                  <EmptyState onOpenQR={() => setIsQRModalOpen(true)} />
                ) : filteredItems.length === 0 ? (
                  <div className="py-10 px-6 text-center bg-[var(--surface-card)] rounded-2xl border border-[var(--border-subtle)] shadow-2xs flex flex-col items-center justify-center gap-3">
                    <div className="w-11 h-11 rounded-2xl bg-[var(--surface-subtle)] border border-[var(--border-inner)] flex items-center justify-center text-[var(--text-muted)]">
                      <span className="material-symbols-outlined text-xl">search_off</span>
                    </div>
                    <div>
                      <h4 className="text-xs sm:text-sm font-bold text-[var(--text-primary)]">موردی با این مشخصات یافت نشد</h4>
                      <p className="text-[11px] text-[var(--text-muted)] mt-1 max-w-sm">
                        {searchQuery
                          ? `هیچ نتیجه‌ای برای جستجوی «${searchQuery}» پیدا نشد.`
                          : 'هیچ موردی مطابق فیلترهای انتخابی نیست.'}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 mt-1 flex-wrap justify-center">
                      {searchQuery && (
                        <button
                          onClick={() => setSearchQuery('')}
                          className="px-3 py-1.5 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 hover:bg-indigo-100 text-indigo-700 dark:text-indigo-200 border border-indigo-200 dark:border-indigo-800 text-[11px] font-bold transition cursor-pointer"
                        >
                          پاک کردن عبارت جستجو
                        </button>
                      )}
                      {(selectedCategoryId || typeFilter !== 'all') && (
                        <button
                          onClick={() => {
                            setSelectedCategoryId(null);
                            setTypeFilter('all');
                          }}
                          className="px-3 py-1.5 rounded-xl bg-[var(--surface-subtle)] hover:bg-[var(--surface-hover)] text-[var(--text-primary)] border border-[var(--border-inner)] text-[11px] font-bold transition cursor-pointer"
                        >
                          نمایش همه موارد
                        </button>
                      )}
                    </div>
                  </div>
                ) : (
                  filteredItems.map((item) => (
                    <ItemCard
                      key={item.id}
                      item={item}
                      categories={categories}
                      onDelete={handleDeleteItem}
                      onUpdateItem={handleUpdateItem}
                      onPreviewFile={(url, name, mime) =>
                        setPreviewFile({ url, name, mime })
                      }
                      isSelected={selectedItemIds.includes(item.id)}
                      onToggleSelect={handleToggleSelect}
                      isSelectionMode={selectedItemIds.length > 0}
                    />
                  ))
                )}
              </section>
            </>
          )}
        </main>
      </div>

      {/* Batch Action Bar */}
      <BatchActionBar
        selectedIds={selectedItemIds}
        totalItemsCount={filteredItems.length}
        items={items}
        categories={categories}
        onSelectAll={handleSelectAll}
        onClearSelection={handleClearSelection}
        onBatchDelete={() => setIsBatchDeleteConfirmOpen(true)}
        onBatchChangeCategory={handleBatchChangeCategory}
        isOperating={isBatchOperating}
      />

      {/* Footer */}
      <footer className="bg-[var(--surface-card)]/95 backdrop-blur-md border-t border-[var(--border-subtle)] py-3 mt-auto">
        <div className="flex flex-col sm:flex-row justify-between items-center px-4 sm:px-6 w-full max-w-[1340px] mx-auto gap-2 text-[11px] text-[var(--text-muted)]">
          <div className="flex items-center gap-1.5 flex-wrap justify-center sm:justify-start">
            <span className="font-bold text-[var(--text-primary)]">
              © ۱۴۰۵ {appName} •
            </span>
            <span>طراحی و توسعه توسط</span>
            <a
              href="https://ahourai.ir"
              target="_blank"
              rel="noopener noreferrer"
              className="text-indigo-600 dark:text-indigo-300 hover:text-indigo-800 dark:hover:text-indigo-200 hover:underline font-extrabold transition inline-flex items-center gap-1"
            >
              <span>استودیو اهورایی</span>
              <span className="text-rose-500 inline-block text-xs select-none">❤️</span>
            </a>
          </div>

          <div className="flex items-center gap-2.5 flex-wrap justify-center text-[11px] font-semibold">
            <button
              onClick={() => setIsSettingsModalOpen(true)}
              className="hover:text-indigo-600 dark:hover:text-indigo-300 px-2 py-1 rounded-lg border border-transparent hover:border-[var(--border-inner)] hover:bg-[var(--surface-hover)] transition cursor-pointer flex items-center gap-1"
            >
              <span className="material-symbols-outlined text-[14px]">settings</span>
              <span>تنظیمات</span>
            </button>
            <button
              onClick={() => setIsRoomLockModalOpen(true)}
              className="hover:text-indigo-600 dark:hover:text-indigo-300 px-2 py-1 rounded-lg border border-transparent hover:border-[var(--border-inner)] hover:bg-[var(--surface-hover)] transition cursor-pointer flex items-center gap-1"
            >
              <span className="material-symbols-outlined text-[14px]">
                {isLocked ? 'lock' : 'lock_open'}
              </span>
              <span>{isLocked ? 'قفل اتاق' : 'تنظیم رمز'}</span>
            </button>
            <button
              onClick={() => setIsQRModalOpen(true)}
              className="hover:text-indigo-600 dark:hover:text-indigo-300 px-2 py-1 rounded-lg border border-transparent hover:border-[var(--border-inner)] hover:bg-[var(--surface-hover)] transition cursor-pointer flex items-center gap-1"
            >
              <span className="material-symbols-outlined text-[14px]">qr_code</span>
              <span>کد QR</span>
            </button>
          </div>
        </div>
      </footer>

      {/* Floating Toast Alert */}
      {toast && (
        <div
          className={`fixed bottom-5 left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 rounded-xl shadow-xl border text-xs font-bold flex items-center gap-2 transition-all ${
            toast.type === 'success'
              ? 'bg-emerald-600 text-white border-emerald-500 shadow-emerald-500/20'
              : 'bg-rose-600 text-white border-rose-500 shadow-rose-500/20'
          }`}
        >
          <span className="material-symbols-outlined text-base">
            {toast.type === 'success' ? 'check_circle' : 'error'}
          </span>
          <span>{toast.message}</span>
        </div>
      )}

      {/* Modals */}
      <QRCodeModal
        isOpen={isQRModalOpen}
        onClose={() => setIsQRModalOpen(false)}
        roomId={roomId}
        isLocked={isLocked}
      />

      <RoomSelectorModal
        isOpen={isRoomModalOpen}
        onClose={() => setIsRoomModalOpen(false)}
        currentRoomId={roomId}
        onSwitchRoom={handleSwitchRoom}
      />

      <RoomLockModal
        isOpen={isRoomLockModalOpen}
        onClose={() => setIsRoomLockModalOpen(false)}
        roomId={roomId}
        isLocked={isLocked}
        onLockUpdated={handleLockUpdated}
        showToast={showToast}
      />

      <SettingsModal
        isOpen={isSettingsModalOpen}
        onClose={() => setIsSettingsModalOpen(false)}
        appName={appName}
        onAppNameChange={handleAppNameChange}
        logoUrl={logoUrl}
        onLogoChange={handleLogoUpdated}
        currentTheme={currentTheme}
        onThemeChange={handleThemeChange}
        roomId={roomId}
        roomPin={roomPin}
        retentionHours={retentionHours}
        onRetentionChange={(hours) => setRetentionHours(hours)}
        showToast={showToast}
        onExportRoom={handleExportRoom}
        isExporting={isExporting}
      />

      <CategoryManagerModal
        isOpen={isCategoryModalOpen}
        onClose={() => setIsCategoryModalOpen(false)}
        categories={categories}
        onSaveCategories={handleSaveCategories}
      />

      <RoomRetentionModal
        isOpen={isRetentionModalOpen}
        onClose={() => setIsRetentionModalOpen(false)}
        roomId={roomId}
        roomPin={roomPin}
        currentRetentionHours={retentionHours}
        onRetentionUpdated={(hours) => setRetentionHours(hours)}
        showToast={showToast}
      />

      <LogoManagerModal
        isOpen={isLogoModalOpen}
        onClose={() => setIsLogoModalOpen(false)}
        onLogoUpdated={handleLogoUpdated}
        showToast={showToast}
      />

      <FilePreviewModal
        isOpen={!!previewFile}
        onClose={() => setPreviewFile(null)}
        fileUrl={previewFile?.url || ''}
        fileName={previewFile?.name || 'فایل'}
        fileMime={previewFile?.mime}
      />

      <ConfirmationModal
        isOpen={isClearConfirmOpen}
        title="پاکسازی تمام موارد اتاق"
        message="آیا مطمئن هستید که می‌خواهید تمام پیام‌ها و فایل‌های آپلود شده در این اتاق را برای همیشه از هاست حذف کنید؟"
        confirmText="بله، همه را پاک کن"
        cancelText="انصراف"
        onConfirm={handleClearAll}
        onClose={() => setIsClearConfirmOpen(false)}
      />

      <ConfirmationModal
        isOpen={isBatchDeleteConfirmOpen}
        title={`حذف دسته‌جمعی ${toPersianDigits(selectedItemIds.length)} مورد`}
        message={`آیا مطمئن هستید که می‌خواهید این ${toPersianDigits(selectedItemIds.length)} مورد انتخاب شده را از هاست حذف کنید؟ فایل‌های مربوطه از فضای دیسک پاک خواهند شد.`}
        confirmText="بله، حذف کن"
        cancelText="انصراف"
        onConfirm={handleExecuteBatchDelete}
        onClose={() => setIsBatchDeleteConfirmOpen(false)}
      />

      <ShareTargetModal
        isOpen={isShareModalOpen}
        onClose={() => setIsShareModalOpen(false)}
        roomId={roomId}
      />
    </div>
  );
}
export default App;
