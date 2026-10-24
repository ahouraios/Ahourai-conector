export interface SharedItem {
  id: string;
  type: 'text' | 'link' | 'file';
  content?: string;
  fileName?: string;
  fileSize?: number;
  fileMime?: string;
  fileUrl?: string;
  storedFileName?: string;
  senderDevice?: 'mobile' | 'desktop';
  categoryId?: string;
  createdAt: number;
  lastEditedAt?: number;
}

export interface Category {
  id: string;
  name: string;
  color: string;
  icon?: string;
}

export type FilterType = 'all' | 'text' | 'link' | 'file' | 'image';

export type AppTheme = 'ocean' | 'gold' | 'emerald' | 'dark' | 'minimal';

export interface RoomStateResponse {
  roomId: string;
  items: SharedItem[];
  categories: Category[];
  isLocked?: boolean;
  isUnlocked?: boolean;
  requiresPin?: boolean;
  retentionHours?: number;
  isTemporary?: boolean;
  expiresAt?: number;
  isExpired?: boolean;
  lastUpdated: number;
}

export interface AppInfo {
  appName: string;
  hasCustomIcon: boolean;
  iconUrl: string;
  developer: string;
  website: string;
}
