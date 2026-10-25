export function formatBytes(bytes: number, decimals = 1): string {
  if (bytes === 0) return '۰ بایت';
  const k = 1024;
  const dm = decimals < 0 ? 0 : decimals;
  const sizes = ['بایت', 'کیلوبایت', 'مگابایت', 'گیگابایت', 'ترابایت'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  const val = parseFloat((bytes / Math.pow(k, i)).toFixed(dm));
  return `${toPersianDigits(val.toString())} ${sizes[i]}`;
}

export function toPersianDigits(str: string | number): string {
  const persianNumbers = ['۰', '۱', '۲', '۳', '۴', '۵', '۶', '۷', '۸', '۹'];
  return String(str).replace(/[0-9]/g, (w) => persianNumbers[+w]);
}

export function isRTL(text: string): boolean {
  if (!text) return true;
  const rtlChars = /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]/;
  const words = text.trim().split(/\s+/);
  if (words.length === 0) return true;
  return rtlChars.test(words[0]);
}

export const isRtlText = isRTL;

export function isValidUrl(string: string): boolean {
  try {
    const url = new URL(string);
    return url.protocol === 'http:' || url.protocol === 'https:';
  } catch (_) {
    return false;
  }
}

export function isMobileDevice(): boolean {
  if (typeof window === 'undefined') return false;
  return /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent) || window.innerWidth < 768;
}

export function formatTimeAgo(timestamp: number): string {
  const now = Date.now();
  const elapsed = Math.floor((now - timestamp) / 1000);

  if (elapsed < 10) return 'همین الان';
  if (elapsed < 60) return `${toPersianDigits(elapsed)} ثانیه پیش`;
  const minutes = Math.floor(elapsed / 60);
  if (minutes < 60) return `${toPersianDigits(minutes)} دقیقه پیش`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${toPersianDigits(hours)} ساعت پیش`;
  const days = Math.floor(hours / 24);
  return `${toPersianDigits(days)} روز پیش`;
}

export async function copyToClipboard(text: string): Promise<boolean> {
  if (!text) return false;
  try {
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fallback to textarea copy below
  }

  try {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.top = '-9999px';
    textarea.style.left = '-9999px';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.focus();
    textarea.select();
    textarea.setSelectionRange(0, text.length);
    const ok = document.execCommand('copy');
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}

export function getSavedRoomPin(roomId: string): string {
  if (typeof window === 'undefined') return '';
  const key = `ahourai_pin_${roomId}`;
  try {
    return sessionStorage.getItem(key) || localStorage.getItem(key) || '';
  } catch {
    return '';
  }
}

export function saveRoomPin(roomId: string, pin: string): void {
  if (typeof window === 'undefined') return;
  const key = `ahourai_pin_${roomId}`;
  try {
    sessionStorage.setItem(key, pin);
    localStorage.setItem(key, pin);
  } catch {}
}

export function clearRoomPin(roomId: string): void {
  if (typeof window === 'undefined') return;
  const key = `ahourai_pin_${roomId}`;
  try {
    sessionStorage.removeItem(key);
    localStorage.removeItem(key);
  } catch {}
}
