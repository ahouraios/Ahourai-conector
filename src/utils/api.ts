import { SharedItem, Category, RoomStateResponse } from '../types';

export async function fetchRoomState(
  roomId: string,
  pin?: string,
  retries = 2
): Promise<RoomStateResponse> {
  const headers: Record<string, string> = {};
  if (pin) headers['x-room-pin'] = pin;

  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      const res = await fetch(`/api/rooms/${encodeURIComponent(roomId)}`, { headers });
      if (!res.ok) {
        const errorData = await res.json().catch(() => ({}));
        throw new Error(errorData.error || `خطا در دریافت اطلاعات اتاق (کد ${res.status})`);
      }
      return await res.json();
    } catch (err: any) {
      if (attempt < retries) {
        // Wait 600ms before next retry
        await new Promise((resolve) => setTimeout(resolve, 600));
        continue;
      }
      throw err;
    }
  }

  throw new Error('خطا در دریافت اطلاعات اتاق');
}

export async function fetchRoomSync(
  roomId: string
): Promise<{
  roomId: string;
  lastUpdated: number;
  itemCount: number;
  isLocked: boolean;
  retentionHours?: number;
  expiresAt?: number;
  isExpired?: boolean;
} | null> {
  try {
    const res = await fetch(`/api/rooms/${encodeURIComponent(roomId)}/sync?t=${Date.now()}`, {
      cache: 'no-store',
    });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
}

export async function unlockRoom(
  roomId: string,
  pin: string
): Promise<{ success: boolean; isLocked?: boolean; isUnlocked?: boolean; error?: string; items?: SharedItem[]; categories?: Category[] }> {
  const res = await fetch(`/api/rooms/${encodeURIComponent(roomId)}/unlock`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ pin }),
  });
  return res.json();
}

export async function setRoomLock(
  roomId: string,
  currentPin?: string,
  newPin?: string
): Promise<{ success: boolean; isLocked: boolean; error?: string; message?: string }> {
  const res = await fetch(`/api/rooms/${encodeURIComponent(roomId)}/lock`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ currentPin, newPin }),
  });
  return res.json();
}

export async function createItem(
  roomId: string,
  payload: {
    type: 'text' | 'link';
    content: string;
    categoryId?: string;
    senderDevice?: 'mobile' | 'desktop';
  },
  pin?: string
): Promise<{ success: boolean; item: SharedItem }> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (pin) headers['x-room-pin'] = pin;

  const res = await fetch(`/api/rooms/${encodeURIComponent(roomId)}/item`, {
    method: 'POST',
    headers,
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error || 'Failed to create item');
  }
  return res.json();
}

export function uploadFilesWithProgress(
  roomId: string,
  files: File[],
  metadata: {
    categoryId?: string;
    senderDevice?: 'mobile' | 'desktop';
    content?: string;
  },
  onProgress?: (percent: number) => void,
  pin?: string
): Promise<{ success: boolean; items: SharedItem[] }> {
  return new Promise((resolve, reject) => {
    if (!files.length) {
      resolve({ success: true, items: [] });
      return;
    }

    const formData = new FormData();
    files.forEach((f) => {
      formData.append('files', f);
    });

    if (metadata.categoryId) formData.append('categoryId', metadata.categoryId);
    if (metadata.senderDevice) formData.append('senderDevice', metadata.senderDevice);
    if (metadata.content) formData.append('content', metadata.content);

    const xhr = new XMLHttpRequest();
    xhr.open('POST', `/api/rooms/${encodeURIComponent(roomId)}/upload`);
    if (pin) {
      xhr.setRequestHeader('x-room-pin', pin);
    }

    if (xhr.upload && onProgress) {
      xhr.upload.onprogress = (e) => {
        if (e.lengthComputable) {
          const percent = Math.round((e.loaded / e.total) * 100);
          onProgress(percent);
        }
      };
    }

    xhr.onload = () => {
      try {
        const contentType = xhr.getResponseHeader('content-type') || '';
        if (xhr.status >= 200 && xhr.status < 300) {
          if (!contentType.includes('application/json')) {
            reject(new Error(`پاسخ نامعتبر سرور (کد وضعیت: ${xhr.status})`));
            return;
          }
          const data = JSON.parse(xhr.responseText);
          const items = Array.isArray(data.items)
            ? data.items
            : data.item
            ? [data.item]
            : [];
          resolve({ success: true, items });
        } else {
          try {
            const errData = JSON.parse(xhr.responseText);
            reject(new Error(errData.error || `خطا در آپلود (کد ${xhr.status})`));
          } catch {
            reject(new Error(`خطا در آپلود فایل (کد ${xhr.status})`));
          }
        }
      } catch (err: any) {
        reject(new Error(err.message || 'خطا در پردازش پاسخ آپلود'));
      }
    };

    xhr.onerror = () => reject(new Error('خطای شبکه در هنگام ارسال فایل به سرور'));
    xhr.send(formData);
  });
}

export function uploadFileWithProgress(
  roomId: string,
  file: File,
  metadata: {
    categoryId?: string;
    senderDevice?: 'mobile' | 'desktop';
    content?: string;
  },
  onProgress?: (percent: number) => void,
  pin?: string
): Promise<{ success: boolean; item: SharedItem }> {
  return uploadFilesWithProgress(roomId, [file], metadata, onProgress, pin).then((res) => ({
    success: res.success,
    item: res.items[0],
  }));
}

export async function deleteRoomItem(roomId: string, itemId: string, pin?: string): Promise<boolean> {
  const headers: Record<string, string> = {};
  if (pin) headers['x-room-pin'] = pin;

  const res = await fetch(`/api/rooms/${encodeURIComponent(roomId)}/item/${encodeURIComponent(itemId)}`, {
    method: 'DELETE',
    headers,
  });
  return res.ok;
}

export async function updateRoomItem(
  roomId: string,
  itemId: string,
  updates: { content?: string; fileName?: string; categoryId?: string },
  pin?: string
): Promise<{ success: boolean; item: SharedItem }> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (pin) headers['x-room-pin'] = pin;

  const res = await fetch(`/api/rooms/${encodeURIComponent(roomId)}/item/${encodeURIComponent(itemId)}`, {
    method: 'PUT',
    headers,
    body: JSON.stringify(updates),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error || 'خطا در ویرایش مورد');
  }
  return res.json();
}

export async function createCustomRoom(params: {
  roomId?: string;
  isTemporary?: boolean;
  durationMinutes?: number;
  pin?: string;
}): Promise<{ success: boolean; roomId: string; isTemporary: boolean; expiresAt?: number; isLocked: boolean }> {
  const res = await fetch('/api/rooms', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error || 'خطا در ساخت اتاق');
  }
  return res.json();
}

export async function updateAppName(appName: string): Promise<{ success: boolean; appName: string }> {
  const res = await fetch('/api/settings/app-name', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ appName }),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error || 'خطا در ذخیره نام برنامه');
  }
  return res.json();
}

export async function clearRoomItems(roomId: string, pin?: string): Promise<boolean> {
  const headers: Record<string, string> = {};
  if (pin) headers['x-room-pin'] = pin;

  const res = await fetch(`/api/rooms/${encodeURIComponent(roomId)}/items`, {
    method: 'DELETE',
    headers,
  });
  return res.ok;
}

export async function updateRoomCategories(
  roomId: string,
  categories: Category[],
  pin?: string
): Promise<Category[]> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (pin) headers['x-room-pin'] = pin;

  const res = await fetch(`/api/rooms/${encodeURIComponent(roomId)}/categories`, {
    method: 'POST',
    headers,
    body: JSON.stringify({ categories }),
  });
  if (!res.ok) {
    throw new Error('Failed to update categories');
  }
  const data = await res.json();
  return data.categories;
}

export function getRoomExportUrl(roomId: string, pin?: string): string {
  const params = new URLSearchParams();
  if (pin) params.set('pin', pin);
  const q = params.toString();
  return `/api/rooms/${encodeURIComponent(roomId)}/export${q ? `?${q}` : ''}`;
}

export async function downloadRoomBackup(roomId: string, pin?: string): Promise<void> {
  const url = getRoomExportUrl(roomId, pin);
  const res = await fetch(url);
  if (!res.ok) {
    let errorMsg = 'خطا در دریافت خروجی اتاق';
    try {
      const data = await res.json();
      if (data.error) errorMsg = data.error;
    } catch {}
    throw new Error(errorMsg);
  }
  const blob = await res.blob();
  const downloadUrl = window.URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.style.display = 'none';
  a.href = downloadUrl;
  const dateStr = new Date().toISOString().slice(0, 10);
  a.download = `ahourai-room-${roomId}-${dateStr}.zip`;
  document.body.appendChild(a);
  a.click();
  setTimeout(() => {
    window.URL.revokeObjectURL(downloadUrl);
    document.body.removeChild(a);
  }, 1000);
}

export async function setRoomRetention(
  roomId: string,
  retentionHours: number,
  pin?: string
): Promise<{ success: boolean; retentionHours: number; message: string }> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (pin) headers['x-room-pin'] = pin;

  const res = await fetch(`/api/rooms/${encodeURIComponent(roomId)}/retention`, {
    method: 'POST',
    headers,
    body: JSON.stringify({ retentionHours }),
  });
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw new Error(data.error || 'خطا در ذخیره تنظیمات انقضای اتاق');
  }
  return res.json();
}

export async function batchDeleteRoomItems(
  roomId: string,
  itemIds: string[],
  pin?: string
): Promise<{ success: boolean; count: number; message: string }> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (pin) headers['x-room-pin'] = pin;

  const res = await fetch(`/api/rooms/${encodeURIComponent(roomId)}/batch-delete`, {
    method: 'POST',
    headers,
    body: JSON.stringify({ itemIds }),
  });
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw new Error(data.error || 'خطا در حذف دسته‌جمعی موارد');
  }
  return res.json();
}

export async function batchChangeItemCategory(
  roomId: string,
  itemIds: string[],
  categoryId: string | null,
  pin?: string
): Promise<{ success: boolean; count: number; message: string }> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (pin) headers['x-room-pin'] = pin;

  const res = await fetch(`/api/rooms/${encodeURIComponent(roomId)}/batch-category`, {
    method: 'POST',
    headers,
    body: JSON.stringify({ itemIds, categoryId }),
  });
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw new Error(data.error || 'خطا در تغییر دسته‌جمعی دسته‌بندی');
  }
  return res.json();
}

export async function fetchAppInfo(): Promise<{ hasCustomIcon: boolean; iconUrl: string; appName: string; developer: string; website: string }> {
  const res = await fetch('/api/settings/app-info');
  return res.json();
}

export async function uploadCustomLogo(file: File): Promise<{ success: boolean; iconUrl: string; message: string }> {
  const formData = new FormData();
  formData.append('icon', file);

  const res = await fetch('/api/settings/app-icon', {
    method: 'POST',
    body: formData,
  });
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw new Error(data.error || 'خطا در آپلود لوگو در هاست');
  }
  return res.json();
}

export async function resetCustomLogo(): Promise<{ success: boolean; message: string }> {
  const res = await fetch('/api/settings/app-icon', {
    method: 'DELETE',
  });
  return res.json();
}

export interface RoomEventHandlers {
  onItemAdded?: (item: SharedItem) => void;
  onItemUpdated?: (item: SharedItem) => void;
  onItemDeleted?: (id: string) => void;
  onItemsBatchDeleted?: (deletedIds: string[]) => void;
  onItemsBatchUpdated?: (itemIds: string[], categoryId: string | null) => void;
  onItemsCleared?: () => void;
  onCategoriesUpdated?: (categories: Category[]) => void;
  onLockChanged?: (isLocked: boolean) => void;
  onRetentionChanged?: (retentionHours: number) => void;
  onItemsPurged?: (count: number, retentionHours: number) => void;
  onRoomExpired?: (data: { roomId: string; message?: string }) => void;
  onStatusChange?: (isConnected: boolean) => void;
}

// Real-time EventSource subscriber
export function subscribeToRoom(
  roomId: string,
  handlersOrOnItemAdded: RoomEventHandlers | ((item: SharedItem) => void),
  onItemDeleted?: (id: string) => void,
  onItemsCleared?: () => void,
  onCategoriesUpdated?: (categories: Category[]) => void,
  onLockChanged?: (isLocked: boolean) => void,
  onStatusChange?: (isConnected: boolean) => void
): () => void {
  let eventSource: EventSource | null = null;
  let isClosed = false;
  let retryTimer: any = null;

  const handlers: RoomEventHandlers =
    typeof handlersOrOnItemAdded === 'function'
      ? {
          onItemAdded: handlersOrOnItemAdded,
          onItemDeleted,
          onItemsCleared,
          onCategoriesUpdated,
          onLockChanged,
          onStatusChange,
        }
      : handlersOrOnItemAdded;

  function connect() {
    if (isClosed) return;

    try {
      eventSource = new EventSource(`/api/events?room=${encodeURIComponent(roomId)}`);

      eventSource.onopen = () => {
        handlers.onStatusChange?.(true);
      };

      eventSource.addEventListener('connected', () => {
        handlers.onStatusChange?.(true);
      });

      eventSource.addEventListener('ping', () => {
        handlers.onStatusChange?.(true);
      });

      eventSource.addEventListener('item_added', (e: MessageEvent) => {
        try {
          const item = JSON.parse(e.data);
          handlers.onItemAdded?.(item);
        } catch {}
      });

      eventSource.addEventListener('item_updated', (e: MessageEvent) => {
        try {
          const item = JSON.parse(e.data);
          handlers.onItemUpdated?.(item);
        } catch {}
      });

      eventSource.addEventListener('room_expired', (e: MessageEvent) => {
        try {
          const data = JSON.parse(e.data);
          handlers.onRoomExpired?.(data);
        } catch {}
      });

      eventSource.addEventListener('item_deleted', (e: MessageEvent) => {
        try {
          const data = JSON.parse(e.data);
          if (data.id) handlers.onItemDeleted?.(data.id);
        } catch {}
      });

      eventSource.addEventListener('items_batch_deleted', (e: MessageEvent) => {
        try {
          const data = JSON.parse(e.data);
          if (Array.isArray(data.deletedIds)) {
            handlers.onItemsBatchDeleted?.(data.deletedIds);
          }
        } catch {}
      });

      eventSource.addEventListener('items_batch_updated', (e: MessageEvent) => {
        try {
          const data = JSON.parse(e.data);
          if (Array.isArray(data.itemIds)) {
            handlers.onItemsBatchUpdated?.(data.itemIds, data.categoryId || null);
          }
        } catch {}
      });

      eventSource.addEventListener('items_cleared', () => {
        handlers.onItemsCleared?.();
      });

      eventSource.addEventListener('categories_updated', (e: MessageEvent) => {
        try {
          const data = JSON.parse(e.data);
          if (data.categories) handlers.onCategoriesUpdated?.(data.categories);
        } catch {}
      });

      eventSource.addEventListener('room_lock_changed', (e: MessageEvent) => {
        try {
          const data = JSON.parse(e.data);
          if (typeof data.isLocked === 'boolean') {
            handlers.onLockChanged?.(data.isLocked);
          }
        } catch {}
      });

      eventSource.addEventListener('room_retention_changed', (e: MessageEvent) => {
        try {
          const data = JSON.parse(e.data);
          if (typeof data.retentionHours === 'number') {
            handlers.onRetentionChanged?.(data.retentionHours);
          }
        } catch {}
      });

      eventSource.addEventListener('items_purged', (e: MessageEvent) => {
        try {
          const data = JSON.parse(e.data);
          handlers.onItemsPurged?.(data.count, data.retentionHours);
        } catch {}
      });

      eventSource.onerror = () => {
        handlers.onStatusChange?.(false);
        if (eventSource) {
          eventSource.close();
          eventSource = null;
        }
        if (!isClosed) {
          retryTimer = setTimeout(connect, 3000);
        }
      };
    } catch {
      handlers.onStatusChange?.(false);
    }
  }

  connect();

  return () => {
    isClosed = true;
    if (retryTimer) clearTimeout(retryTimer);
    if (eventSource) {
      eventSource.close();
      eventSource = null;
    }
  };
}
