import express, { Request, Response } from 'express';
import cors from 'cors';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { ZipArchive } from 'archiver';

const app = express();
const PORT = process.env.PORT || 3000;

// Resolve application root reliably across dev, bundled dist/server.cjs, and cPanel Passenger
function resolveAppRoot(): string {
  const cwd = process.cwd();
  if (fs.existsSync(path.join(cwd, 'package.json'))) {
    return cwd;
  }
  if (typeof __dirname !== 'undefined') {
    if (fs.existsSync(path.join(__dirname, 'package.json'))) {
      return __dirname;
    }
    const parentDir = path.resolve(__dirname, '..');
    if (fs.existsSync(path.join(parentDir, 'package.json'))) {
      return parentDir;
    }
  }
  return cwd;
}

const APP_ROOT = resolveAppRoot();
const isBundledCjs = typeof __filename !== 'undefined' && __filename.endsWith('.cjs');
const isProd = process.env.NODE_ENV === 'production' || isBundledCjs;

// Ensure data and upload directories exist in persistent host storage
const DATA_DIR = path.join(APP_ROOT, 'data');
const UPLOAD_DIR = path.join(DATA_DIR, 'uploads');
const DB_FILE = path.join(DATA_DIR, 'db.json');
const DB_BACKUP_FILE = path.join(DATA_DIR, 'db.json.bak');

if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
if (!fs.existsSync(UPLOAD_DIR)) fs.mkdirSync(UPLOAD_DIR, { recursive: true });

// Basic types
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

interface RoomData {
  items: SharedItem[];
  categories: Category[];
  pin?: string;
  retentionHours?: number; // 0 or undefined = no expiry, otherwise hours (e.g. 24, 72, 168)
  lastUpdated: number;
  isTemporary?: boolean;
  expiresAt?: number;
  createdAt?: number;
}

// In-Memory & Persistent Storage
let db: { rooms: Record<string, RoomData> } = { rooms: {} };

const SETTINGS_FILE = path.join(DATA_DIR, 'settings.json');
let appSettings = {
  appName: 'رابط اهورایی',
};

function loadSettings() {
  try {
    if (fs.existsSync(SETTINGS_FILE)) {
      const data = fs.readFileSync(SETTINGS_FILE, 'utf-8');
      if (data.trim()) {
        appSettings = { ...appSettings, ...JSON.parse(data) };
      }
    }
  } catch (err) {
    console.error('Error loading settings.json:', err);
  }
}

function saveSettings() {
  try {
    const tmpFile = `${SETTINGS_FILE}.tmp`;
    fs.writeFileSync(tmpFile, JSON.stringify(appSettings, null, 2), 'utf-8');
    fs.renameSync(tmpFile, SETTINGS_FILE);
  } catch (err) {
    console.error('Error saving settings.json:', err);
  }
}

loadSettings();

function loadDb() {
  try {
    if (fs.existsSync(DB_FILE)) {
      const data = fs.readFileSync(DB_FILE, 'utf-8');
      if (data.trim()) {
        const parsed = JSON.parse(data);
        if (parsed && typeof parsed.rooms === 'object') {
          db = parsed;
          return;
        }
      }
    }
  } catch (err) {
    console.error('Error loading db.json, attempting recovery from backup:', err);
  }

  // Fallback recovery from backup if primary db.json was interrupted
  try {
    if (fs.existsSync(DB_BACKUP_FILE)) {
      const backupData = fs.readFileSync(DB_BACKUP_FILE, 'utf-8');
      if (backupData.trim()) {
        const parsedBackup = JSON.parse(backupData);
        if (parsedBackup && typeof parsedBackup.rooms === 'object') {
          db = parsedBackup;
          fs.writeFileSync(DB_FILE, JSON.stringify(db, null, 2), 'utf-8');
          console.log('[DB Recovery] Successfully restored db.json from backup');
        }
      }
    }
  } catch (backupErr) {
    console.error('Error loading db.json.bak:', backupErr);
  }
}

let isSavingDb = false;
let pendingSaveDb = false;

function saveDb() {
  if (isSavingDb) {
    pendingSaveDb = true;
    return;
  }
  isSavingDb = true;
  try {
    const serialized = JSON.stringify(db, null, 2);
    const tmpFile = `${DB_FILE}.tmp`;
    fs.writeFileSync(tmpFile, serialized, 'utf-8');
    fs.renameSync(tmpFile, DB_FILE);
    try {
      fs.writeFileSync(DB_BACKUP_FILE, serialized, 'utf-8');
    } catch {}
  } catch (err) {
    console.error('Error saving db.json:', err);
  } finally {
    isSavingDb = false;
    if (pendingSaveDb) {
      pendingSaveDb = false;
      saveDb();
    }
  }
}

loadDb();

// Default Categories for new rooms
const DEFAULT_CATEGORIES: Category[] = [
  { id: 'cat_work', name: 'کاری و پروژه‌ها', color: 'blue', icon: 'Briefcase' },
  { id: 'cat_personal', name: 'شخصی و یادداشت‌ها', color: 'emerald', icon: 'User' },
  { id: 'cat_media', name: 'رسانه و تصاویر', color: 'purple', icon: 'Image' },
  { id: 'cat_links', name: 'پیوندها و مقالات', color: 'amber', icon: 'Bookmark' },
];

function getOrCreateRoom(roomId: string): RoomData {
  const normId = (roomId || '1000').trim().toLowerCase();
  if (!db.rooms[normId]) {
    db.rooms[normId] = {
      items: [],
      categories: [...DEFAULT_CATEGORIES],
      retentionHours: 0,
      lastUpdated: Date.now(),
      createdAt: Date.now(),
    };
    saveDb();
  }
  return db.rooms[normId];
}

// Background Auto-Expiry / Auto-Purge Worker
function purgeExpiredItems() {
  const now = Date.now();
  let anyPurged = false;

  for (const [roomId, room] of Object.entries(db.rooms)) {
    // 1. Check Temporary Room Lifetime
    if (room.expiresAt && now > room.expiresAt) {
      for (const it of room.items) {
        if (it.storedFileName) {
          const filePath = path.join(UPLOAD_DIR, it.storedFileName);
          if (fs.existsSync(filePath)) {
            try { fs.unlinkSync(filePath); } catch {}
          }
        }
      }
      broadcastToRoom(roomId, 'room_expired', { roomId, message: 'زمان این اتاق موقت به پایان رسید' });
      delete db.rooms[roomId];
      anyPurged = true;
      console.log(`[Auto-Purge] Temporary room ${roomId} expired and destroyed`);
      continue;
    }

    // 2. Check Item Retention
    if (room.retentionHours && room.retentionHours > 0) {
      const maxAgeMs = room.retentionHours * 60 * 60 * 1000;
      const keptItems: SharedItem[] = [];
      const purgedItems: SharedItem[] = [];

      for (const item of room.items) {
        if (now - item.createdAt > maxAgeMs) {
          purgedItems.push(item);
        } else {
          keptItems.push(item);
        }
      }

      if (purgedItems.length > 0) {
        anyPurged = true;
        room.items = keptItems;
        room.lastUpdated = now;

        // Clean up file storage on host disk
        for (const it of purgedItems) {
          if (it.storedFileName) {
            const filePath = path.join(UPLOAD_DIR, it.storedFileName);
            if (fs.existsSync(filePath)) {
              try { fs.unlinkSync(filePath); } catch {}
            }
          }
        }

        console.log(`[Auto-Expiry] Purged ${purgedItems.length} expired items from room ${roomId}`);
        broadcastToRoom(roomId, 'items_purged', { count: purgedItems.length, retentionHours: room.retentionHours });
      }
    }
  }

  if (anyPurged) {
    saveDb();
  }
}

// Run auto-purge every 1 minute so temporary rooms expire promptly
setInterval(purgeExpiredItems, 60 * 1000);
setTimeout(purgeExpiredItems, 3000);

// SSE Clients Registry: roomId -> Set<Response>
const sseClients: Map<string, Set<Response>> = new Map();

function broadcastToRoom(roomId: string, event: string, payload: any) {
  const normId = (roomId || '1000').trim().toLowerCase();
  const clients = sseClients.get(normId);
  if (clients && clients.size > 0) {
    const data = `event: ${event}\ndata: ${JSON.stringify(payload)}\n\n`;
    clients.forEach((res) => {
      try {
        res.write(data);
      } catch {
        clients.delete(res);
      }
    });
  }
}

// Multer storage for ultra-fast direct file uploads
const storage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    cb(null, UPLOAD_DIR);
  },
  filename: (_req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
    const safeName = Buffer.from(file.originalname, 'latin1').toString('utf8');
    const ext = path.extname(safeName);
    cb(null, `${uniqueSuffix}${ext}`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 500 * 1024 * 1024 }, // 500 MB max
});

app.use(cors());
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));

// Prevent reverse proxy / LiteSpeed / browser caching on dynamic API routes
app.use('/api', (req: Request, res: Response, next) => {
  if (!req.path.startsWith('/files/')) {
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
    res.setHeader('Pragma', 'no-cache');
    res.setHeader('Expires', '0');
    res.setHeader('X-LiteSpeed-Cache-Control', 'no-cache');
  }
  next();
});

// Helper to find original file metadata by stored disk filename
function findFileMetadata(storedFileName: string): { fileName?: string; fileMime?: string } | null {
  for (const room of Object.values(db.rooms)) {
    for (const item of room.items) {
      if (item.storedFileName === storedFileName) {
        return { fileName: item.fileName, fileMime: item.fileMime };
      }
    }
  }
  return null;
}

// Smart file serving with original UTF-8 / Persian filename preservation & range support
app.get('/api/files/:filename', (req: Request, res: Response) => {
  const rawFilename = path.basename(String(req.params.filename || ''));
  const filePath = path.join(UPLOAD_DIR, rawFilename);

  if (!rawFilename || !fs.existsSync(filePath)) {
    res.status(404).json({ error: 'فایل مورد نظر در هاست یافت نشد' });
    return;
  }

  const meta = findFileMetadata(rawFilename);
  const originalName = (req.query.name as string) || meta?.fileName || rawFilename;
  const forceDownload = req.query.download === '1' || req.query.download === 'true';
  const asciiFallback = originalName.replace(/[^\x20-\x7E]/g, '_') || 'file';
  const dispositionType = forceDownload ? 'attachment' : 'inline';

  res.setHeader(
    'Content-Disposition',
    `${dispositionType}; filename="${asciiFallback.replace(/"/g, '')}"; filename*=UTF-8''${encodeURIComponent(originalName)}`
  );

  if (meta?.fileMime && meta.fileMime !== 'application/octet-stream') {
    res.setHeader('Content-Type', meta.fileMime);
  }

  res.sendFile(filePath);
});

// Fallback static middleware for uploaded files
app.use('/api/files', express.static(UPLOAD_DIR));

// App Custom Icon Storage Path
const CUSTOM_ICON_PATH = path.join(DATA_DIR, 'app-icon.png');

// Serve custom app icon if exists, otherwise fallback to public logo
app.get('/api/app-icon', (_req: Request, res: Response) => {
  if (fs.existsSync(CUSTOM_ICON_PATH)) {
    res.sendFile(CUSTOM_ICON_PATH);
  } else {
    const defaultIcon = path.join(APP_ROOT, 'public', 'logo.svg');
    if (fs.existsSync(defaultIcon)) {
      res.sendFile(defaultIcon);
    } else {
      res.status(404).send('Icon not found');
    }
  }
});

function syncCustomIconFiles() {
  try {
    if (fs.existsSync(CUSTOM_ICON_PATH)) {
      const pubDir = path.join(APP_ROOT, 'public');
      if (fs.existsSync(pubDir)) {
        fs.copyFileSync(CUSTOM_ICON_PATH, path.join(pubDir, 'custom-logo.png'));
        fs.copyFileSync(CUSTOM_ICON_PATH, path.join(pubDir, 'apple-touch-icon.png'));
        fs.copyFileSync(CUSTOM_ICON_PATH, path.join(pubDir, 'pwa-192x192.png'));
        fs.copyFileSync(CUSTOM_ICON_PATH, path.join(pubDir, 'pwa-512x512.png'));
        fs.copyFileSync(CUSTOM_ICON_PATH, path.join(pubDir, 'pwa-maskable-512x512.png'));
      }
    }
  } catch (err) {
    console.error('Error syncing custom icon files to public folder:', err);
  }
}

// Initial sync if custom icon already exists
if (fs.existsSync(CUSTOM_ICON_PATH)) {
  syncCustomIconFiles();
}

// App information & branding status
app.get('/api/settings/app-info', (_req: Request, res: Response) => {
  const hasCustomIcon = fs.existsSync(CUSTOM_ICON_PATH);
  res.json({
    hasCustomIcon,
    iconUrl: hasCustomIcon ? `/api/app-icon?t=${Date.now()}` : '/logo.svg',
    appName: appSettings.appName || 'رابط اهورایی',
    developer: 'استودیو اهورایی',
    website: 'https://ahourai.ir',
  });
});

// Update application title/name
app.post('/api/settings/app-name', (req: Request, res: Response) => {
  const { appName } = req.body;
  if (typeof appName === 'string' && appName.trim()) {
    appSettings.appName = appName.trim();
    saveSettings();
    res.json({ success: true, appName: appSettings.appName });
  } else {
    res.status(400).json({ error: 'نام برنامه نامعتبر است' });
  }
});

// Upload and set custom app icon (persists on server for all devices & mobile installation)
app.post('/api/settings/app-icon', upload.single('icon'), (req: Request, res: Response) => {
  try {
    if (req.file) {
      fs.copyFileSync(req.file.path, CUSTOM_ICON_PATH);
      try { fs.unlinkSync(req.file.path); } catch {}
    } else if (req.body.imageBase64) {
      const base64Data = req.body.imageBase64.replace(/^data:image\/\w+;base64,/, '');
      fs.writeFileSync(CUSTOM_ICON_PATH, Buffer.from(base64Data, 'base64'));
    } else {
      res.status(400).json({ error: 'هیچ تصویری برای آپلود ارسال نشده است' });
      return;
    }

    syncCustomIconFiles();
    res.json({ success: true, iconUrl: `/api/app-icon?t=${Date.now()}`, message: 'لوگو با موفقیت در هاست ذخیره و فعال شد' });
  } catch (err: any) {
    res.status(500).json({ error: 'خطا در ذخیره لوگو در هاست' });
  }
});

// Reset custom app icon to default
app.delete('/api/settings/app-icon', (_req: Request, res: Response) => {
  if (fs.existsSync(CUSTOM_ICON_PATH)) {
    try { fs.unlinkSync(CUSTOM_ICON_PATH); } catch {}
  }
  const customPub = path.join(process.cwd(), 'public', 'custom-logo.png');
  if (fs.existsSync(customPub)) {
    try { fs.unlinkSync(customPub); } catch {}
  }
  res.json({ success: true, iconUrl: null, message: 'لوگوی سامانه به حالت پیش‌فرض بازگشت' });
});

// Dynamic Web App Manifest serving custom icon if configured
app.get('/manifest.json', (_req: Request, res: Response) => {
  const hasCustomIcon = fs.existsSync(CUSTOM_ICON_PATH);
  const iconSrc = hasCustomIcon ? `/api/app-icon` : `/pwa-192x192.png`;
  const icon512Src = hasCustomIcon ? `/api/app-icon` : `/pwa-512x512.png`;
  const maskableSrc = hasCustomIcon ? `/api/app-icon` : `/pwa-maskable-512x512.png`;
  
  const manifest = {
    name: 'رابط اهورایی | Ahourai Link',
    short_name: 'رابط اهورایی',
    description: 'انتقال سریع و مستقیم متن، لینک و فایل بین گوشی و سیستم با ذخیره در هاست',
    start_url: '/',
    id: '/',
    scope: '/',
    display: 'standalone',
    orientation: 'portrait-primary',
    background_color: '#f7f9fb',
    theme_color: '#00687a',
    lang: 'fa',
    dir: 'rtl',
    categories: ['utilities', 'productivity'],
    icons: [
      {
        src: iconSrc,
        sizes: '192x192',
        type: 'image/png',
        purpose: 'any'
      },
      {
        src: icon512Src,
        sizes: '512x512',
        type: 'image/png',
        purpose: 'any'
      },
      {
        src: maskableSrc,
        sizes: '512x512',
        type: 'image/png',
        purpose: 'maskable'
      },
      {
        src: '/logo.svg',
        sizes: '512x512',
        type: 'image/svg+xml',
        purpose: 'any'
      }
    ],
    share_target: {
      action: '/share-target',
      method: 'POST',
      enctype: 'multipart/form-data',
      params: {
        title: 'title',
        text: 'text',
        url: 'url',
        files: [
          {
            name: 'files',
            accept: ['*/*']
          }
        ]
      }
    }
  };

  res.setHeader('Content-Type', 'application/manifest+json');
  res.json(manifest);
});

// Web Share Target Endpoint: Handles files & text shared from Android Share sheet
app.post('/share-target', upload.array('files', 20), (req: Request, res: Response) => {
  // Determine room from query param, cookie, or fallback to '1000'
  const cookieRoom = req.headers.cookie?.match(/ahourai_room=([^;]+)/)?.[1];
  const queryRoom = req.query.room as string | undefined;
  const targetRoom = (queryRoom || cookieRoom || '1000').trim().toLowerCase().replace(/[^a-zA-Z0-9_-]/g, '') || '1000';
  const room = getOrCreateRoom(targetRoom);

  let itemsCreated = 0;

  // Process uploaded files from mobile share sheet
  if (req.files && Array.isArray(req.files) && req.files.length > 0) {
    req.files.forEach((file: Express.Multer.File) => {
      const safeOriginalName = Buffer.from(file.originalname, 'latin1').toString('utf8');
      const item: SharedItem = {
        id: `item_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
        type: 'file',
        fileName: safeOriginalName,
        fileSize: file.size,
        fileMime: file.mimetype || 'application/octet-stream',
        storedFileName: file.filename,
        fileUrl: `/api/files/${file.filename}`,
        senderDevice: 'mobile',
        createdAt: Date.now(),
      };
      room.items.unshift(item);
      itemsCreated++;
      broadcastToRoom(targetRoom, 'item_added', item);
    });
  }

  // Process text or link shared from mobile share sheet
  const text = (req.body.text || req.body.title || '').trim();
  const url = (req.body.url || '').trim();
  const combined = url ? (text && text !== url ? `${text}\n${url}` : url) : text;

  if (combined) {
    const isUrl = /^https?:\/\//i.test(combined);
    const item: SharedItem = {
      id: `item_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
      type: isUrl ? 'link' : 'text',
      content: combined,
      senderDevice: 'mobile',
      createdAt: Date.now(),
    };
    room.items.unshift(item);
    itemsCreated++;
    broadcastToRoom(targetRoom, 'item_added', item);
  }

  room.lastUpdated = Date.now();
  saveDb();

  // Redirect mobile browser to active room with notification flag
  res.redirect(`/?room=${encodeURIComponent(targetRoom)}&shared=${itemsCreated || 1}`);
});


// SSE Endpoint for Instant Live Updates (Hardened for cPanel / LiteSpeed / Nginx / Passenger)
app.get('/api/events', (req: Request, res: Response) => {
  const roomId = ((req.query.room as string) || '1000').trim().toLowerCase();

  res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store, no-cache, no-transform, must-revalidate');
  res.setHeader('Connection', 'keep-alive');
  res.setHeader('X-Accel-Buffering', 'no');
  res.setHeader('X-LiteSpeed-Cache-Control', 'no-cache');
  if (req.socket) {
    req.socket.setNoDelay(true);
    req.socket.setKeepAlive(true);
  }
  res.flushHeaders();

  if (!sseClients.has(roomId)) {
    sseClients.set(roomId, new Set());
  }
  sseClients.get(roomId)!.add(res);

  // Send 2KB padding comment to force cPanel Apache/LiteSpeed/Passenger proxies to flush immediately
  res.write(`: ${' '.repeat(2048)}\n\n`);
  // Send initial connected state
  res.write(`event: connected\ndata: ${JSON.stringify({ roomId, timestamp: Date.now() })}\n\n`);

  // Send periodic heartbeat every 15s so mobile networks and reverse proxies never drop the connection
  const heartbeatInterval = setInterval(() => {
    try {
      res.write(`event: ping\ndata: ${JSON.stringify({ t: Date.now() })}\n\n`);
    } catch {
      clearInterval(heartbeatInterval);
      const clients = sseClients.get(roomId);
      if (clients) clients.delete(res);
    }
  }, 15000);

  req.on('close', () => {
    clearInterval(heartbeatInterval);
    const clients = sseClients.get(roomId);
    if (clients) {
      clients.delete(res);
      if (clients.size === 0) sseClients.delete(roomId);
    }
  });
});

// Helper to check room PIN authentication
function checkRoomAuth(room: RoomData, req: Request): boolean {
  if (!room.pin) return true;
  const providedPin =
    (req.headers['x-room-pin'] as string) ||
    (req.query.pin as string) ||
    (req.body?.pin as string);
  return Boolean(providedPin && providedPin === room.pin);
}

// API Routes

// 0. Create room (regular or temporary with expiration and optional PIN)
app.post('/api/rooms', (req: Request, res: Response) => {
  let roomId = (req.body.roomId || '').trim().toLowerCase().replace(/[^a-zA-Z0-9_-]/g, '');
  if (!roomId) {
    roomId = `temp-${Math.floor(1000 + Math.random() * 9000)}`;
  }

  const isTemporary = Boolean(req.body.isTemporary);
  const durationMinutes = Number(req.body.durationMinutes) || 60;
  const pin = (req.body.pin || '').toString().trim();

  const room = getOrCreateRoom(roomId);
  if (isTemporary) {
    room.isTemporary = true;
    room.expiresAt = Date.now() + durationMinutes * 60 * 1000;
  }
  if (pin) {
    room.pin = pin;
  }
  room.lastUpdated = Date.now();
  saveDb();

  res.json({
    success: true,
    roomId,
    isTemporary: Boolean(room.isTemporary),
    expiresAt: room.expiresAt,
    isLocked: Boolean(room.pin),
  });
});

// 1. Get room state
app.get('/api/rooms/:roomId', (req: Request, res: Response) => {
  const roomId = String(req.params.roomId);
  const room = getOrCreateRoom(roomId);

  // Check if temporary room already expired
  if (room.expiresAt && Date.now() > room.expiresAt) {
    for (const it of room.items) {
      if (it.storedFileName) {
        const filePath = path.join(UPLOAD_DIR, it.storedFileName);
        if (fs.existsSync(filePath)) {
          try { fs.unlinkSync(filePath); } catch {}
        }
      }
    }
    delete db.rooms[roomId];
    saveDb();
    res.status(410).json({
      error: 'زمان این اتاق موقت به پایان رسیده و پاکسازی شده است',
      isExpired: true,
      roomId,
    });
    return;
  }

  const isLocked = Boolean(room.pin);
  const isAuthorized = checkRoomAuth(room, req);

  if (isLocked && !isAuthorized) {
    res.json({
      roomId,
      isLocked: true,
      isUnlocked: false,
      requiresPin: true,
      items: [],
      categories: [],
      retentionHours: room.retentionHours || 0,
      isTemporary: Boolean(room.isTemporary),
      expiresAt: room.expiresAt,
      lastUpdated: room.lastUpdated,
    });
    return;
  }

  res.json({
    roomId,
    isLocked,
    isUnlocked: true,
    requiresPin: false,
    items: room.items,
    categories: room.categories,
    retentionHours: room.retentionHours || 0,
    isTemporary: Boolean(room.isTemporary),
    expiresAt: room.expiresAt,
    lastUpdated: room.lastUpdated,
  });
});

// 1.05 Lightweight Delta Sync Check (Fallback for mobile/desktop when proxy buffers SSE)
app.get('/api/rooms/:roomId/sync', (req: Request, res: Response) => {
  const roomId = String(req.params.roomId).trim().toLowerCase();
  const room = getOrCreateRoom(roomId);

  if (room.expiresAt && Date.now() > room.expiresAt) {
    res.json({ isExpired: true, roomId, lastUpdated: Date.now() });
    return;
  }

  res.json({
    roomId,
    lastUpdated: room.lastUpdated,
    itemCount: room.items.length,
    isLocked: Boolean(room.pin),
    retentionHours: room.retentionHours || 0,
    expiresAt: room.expiresAt,
  });
});

// 1.1 Unlock room / Verify PIN
app.post('/api/rooms/:roomId/unlock', (req: Request, res: Response) => {
  const roomId = String(req.params.roomId);
  const room = getOrCreateRoom(roomId);
  const pin = (req.body.pin || '').toString().trim();

  if (!room.pin) {
    res.json({
      success: true,
      isLocked: false,
      isUnlocked: true,
      retentionHours: room.retentionHours || 0,
      isTemporary: Boolean(room.isTemporary),
      expiresAt: room.expiresAt,
    });
    return;
  }

  if (pin === room.pin) {
    res.json({
      success: true,
      isLocked: true,
      isUnlocked: true,
      items: room.items,
      categories: room.categories,
      retentionHours: room.retentionHours || 0,
      isTemporary: Boolean(room.isTemporary),
      expiresAt: room.expiresAt,
      lastUpdated: room.lastUpdated,
    });
  } else {
    res.status(401).json({
      success: false,
      error: 'رمز عبور وارد شده نادرست است',
    });
  }
});

// 1.2 Set, change, or remove room lock (PIN)
app.post('/api/rooms/:roomId/lock', (req: Request, res: Response) => {
  const roomId = String(req.params.roomId);
  const room = getOrCreateRoom(roomId);
  const { currentPin, newPin } = req.body;

  // If room already has a pin, verify currentPin
  if (room.pin) {
    const cleanCurrent = (currentPin || '').toString().trim();
    if (cleanCurrent !== room.pin) {
      res.status(401).json({ error: 'رمز عبور فعلی نادرست است' });
      return;
    }
  }

  const cleanNew = (newPin || '').toString().trim();
  if (cleanNew) {
    // Set or change PIN
    room.pin = cleanNew;
    room.lastUpdated = Date.now();
    saveDb();
    broadcastToRoom(roomId, 'room_lock_changed', { isLocked: true });
    res.json({ success: true, isLocked: true, message: 'قفل اتاق با موفقیت فعال شد' });
  } else {
    // Remove PIN (Unlock room completely)
    delete room.pin;
    room.lastUpdated = Date.now();
    saveDb();
    broadcastToRoom(roomId, 'room_lock_changed', { isLocked: false });
    res.json({ success: true, isLocked: false, message: 'قفل اتاق برداشته شد' });
  }
});

// 2. Add a new item (text or link)
app.post('/api/rooms/:roomId/item', (req: Request, res: Response) => {
  const roomId = String(req.params.roomId);
  const room = getOrCreateRoom(roomId);

  if (!checkRoomAuth(room, req)) {
    res.status(403).json({ error: 'اتاق قفل است. لطفا ابتدا رمز عبور را وارد کنید.' });
    return;
  }

  const { type, content, categoryId, senderDevice } = req.body;

  if (!content && type !== 'file') {
    res.status(400).json({ error: 'Content is required' });
    return;
  }

  const newItem: SharedItem = {
    id: 'item_' + Date.now() + '_' + Math.random().toString(36).substring(2, 7),
    type: type || 'text',
    content: (content || '').trim(),
    categoryId: categoryId || undefined,
    senderDevice: senderDevice || 'desktop',
    createdAt: Date.now(),
  };

  room.items.unshift(newItem);
  room.lastUpdated = Date.now();
  saveDb();

  broadcastToRoom(roomId, 'item_added', newItem);
  res.json({ success: true, item: newItem });
});

// 2.1 Edit/Update an item (Text, caption, file name, or category)
app.put('/api/rooms/:roomId/item/:id', (req: Request, res: Response) => {
  const roomId = String(req.params.roomId);
  const itemId = String(req.params.id);
  const room = getOrCreateRoom(roomId);

  if (!checkRoomAuth(room, req)) {
    res.status(403).json({ error: 'اتاق قفل است. لطفا ابتدا رمز عبور را وارد کنید.' });
    return;
  }

  const targetIndex = room.items.findIndex((it) => it.id === itemId);
  if (targetIndex === -1) {
    res.status(404).json({ error: 'مورد پیدا نشد' });
    return;
  }

  const item = room.items[targetIndex];
  const { content, fileName, categoryId } = req.body;

  if (content !== undefined) {
    item.content = String(content);
  }
  if (fileName !== undefined && item.type === 'file') {
    item.fileName = String(fileName).trim() || item.fileName;
  }
  if (categoryId !== undefined) {
    item.categoryId = categoryId ? String(categoryId) : undefined;
  }

  item.lastEditedAt = Date.now();
  room.lastUpdated = Date.now();
  saveDb();

  broadcastToRoom(roomId, 'item_updated', item);
  res.json({ success: true, item });
});

// 3. Upload file(s) directly to the host (Single or Multiple with Optional Note)
app.post('/api/rooms/:roomId/upload', (req: Request, res: Response) => {
  upload.any()(req, res, (err: any) => {
    if (err) {
      console.error('Upload multer error:', err);
      return res.status(400).json({ error: err.message || 'خطا در آپلود فایل' });
    }

    try {
      const roomId = String(req.params.roomId);
      const room = getOrCreateRoom(roomId);

      if (!checkRoomAuth(room, req)) {
        return res.status(403).json({ error: 'اتاق قفل است. لطفا ابتدا رمز عبور را وارد کنید.' });
      }

      const rawFiles = Array.isArray(req.files) ? req.files : (req.file ? [req.file] : []);
      if (!rawFiles.length) {
        return res.status(400).json({ error: 'هیچ فایلی برای آپلود انتخاب نشده است' });
      }

      const createdItems: SharedItem[] = [];

      for (const f of rawFiles) {
        // Preserve UTF-8 original filename
        let originalName = f.originalname || 'file';
        try {
          originalName = Buffer.from(f.originalname, 'latin1').toString('utf8');
        } catch {}

        const newItem: SharedItem = {
          id: 'file_' + Date.now() + '_' + Math.random().toString(36).substring(2, 7),
          type: 'file',
          fileName: originalName,
          fileSize: f.size,
          fileMime: f.mimetype || 'application/octet-stream',
          storedFileName: f.filename,
          fileUrl: `/api/files/${f.filename}`,
          content: (req.body.content || '').trim(),
          categoryId: req.body.categoryId || undefined,
          senderDevice: req.body.senderDevice || 'mobile',
          createdAt: Date.now(),
        };

        room.items.unshift(newItem);
        createdItems.push(newItem);
        broadcastToRoom(roomId, 'item_added', newItem);
      }

      room.lastUpdated = Date.now();
      saveDb();

      return res.json({
        success: true,
        items: createdItems,
        item: createdItems[0],
      });
    } catch (handlerErr: any) {
      console.error('Upload processing error:', handlerErr);
      return res.status(500).json({ error: handlerErr.message || 'خطای سرور در ذخیره‌سازی فایل' });
    }
  });
});

// 4. Delete an item
app.delete('/api/rooms/:roomId/item/:id', (req: Request, res: Response) => {
  const roomId = String(req.params.roomId);
  const itemId = String(req.params.id);
  const room = getOrCreateRoom(roomId);

  if (!checkRoomAuth(room, req)) {
    res.status(403).json({ error: 'اتاق قفل است. لطفا ابتدا رمز عبور را وارد کنید.' });
    return;
  }

  const itemIndex = room.items.findIndex((it) => it.id === itemId);
  if (itemIndex !== -1) {
    const [deletedItem] = room.items.splice(itemIndex, 1);
    room.lastUpdated = Date.now();
    saveDb();

    // If it was a stored file on disk, clean it up
    if (deletedItem.storedFileName) {
      const filePath = path.join(UPLOAD_DIR, deletedItem.storedFileName);
      if (fs.existsSync(filePath)) {
        try { fs.unlinkSync(filePath); } catch {}
      }
    }

    broadcastToRoom(roomId, 'item_deleted', { id: itemId });
    res.json({ success: true });
  } else {
    res.status(404).json({ error: 'Item not found' });
  }
});

// 5. Clear all items in room
app.delete('/api/rooms/:roomId/items', (req: Request, res: Response) => {
  const roomId = String(req.params.roomId);
  const room = getOrCreateRoom(roomId);

  if (!checkRoomAuth(room, req)) {
    res.status(403).json({ error: 'اتاق قفل است. لطفا ابتدا رمز عبور را وارد کنید.' });
    return;
  }

  // Clean up files on disk
  room.items.forEach((it) => {
    if (it.storedFileName) {
      const filePath = path.join(UPLOAD_DIR, it.storedFileName);
      if (fs.existsSync(filePath)) {
        try { fs.unlinkSync(filePath); } catch {}
      }
    }
  });

  room.items = [];
  room.lastUpdated = Date.now();
  saveDb();

  broadcastToRoom(roomId, 'items_cleared', {});
  res.json({ success: true });
});

// 6. Update Categories for a room (Prevents categories from ever disappearing!)
app.post('/api/rooms/:roomId/categories', (req: Request, res: Response) => {
  const roomId = String(req.params.roomId);
  const room = getOrCreateRoom(roomId);

  if (!checkRoomAuth(room, req)) {
    res.status(403).json({ error: 'اتاق قفل است. لطفا ابتدا رمز عبور را وارد کنید.' });
    return;
  }

  const { categories } = req.body;

  if (Array.isArray(categories)) {
    room.categories = categories;
    room.lastUpdated = Date.now();
    saveDb();

    broadcastToRoom(roomId, 'categories_updated', { categories });
    res.json({ success: true, categories: room.categories });
  } else {
    res.status(400).json({ error: 'Categories array expected' });
  }
});

// 6.1 Batch Actions: Delete multiple items at once
app.post('/api/rooms/:roomId/batch-delete', (req: Request, res: Response) => {
  const roomId = String(req.params.roomId);
  const room = getOrCreateRoom(roomId);

  if (!checkRoomAuth(room, req)) {
    res.status(403).json({ error: 'اتاق قفل است. لطفا ابتدا رمز عبور را وارد کنید.' });
    return;
  }

  const { itemIds } = req.body;
  if (!Array.isArray(itemIds) || itemIds.length === 0) {
    res.status(400).json({ error: 'لیست شناسه‌های موارد ارسال نشده است' });
    return;
  }

  const idSet = new Set(itemIds);
  const keptItems: SharedItem[] = [];
  const deletedItems: SharedItem[] = [];

  for (const item of room.items) {
    if (idSet.has(item.id)) {
      deletedItems.push(item);
      if (item.storedFileName) {
        const filePath = path.join(UPLOAD_DIR, item.storedFileName);
        if (fs.existsSync(filePath)) {
          try { fs.unlinkSync(filePath); } catch {}
        }
      }
    } else {
      keptItems.push(item);
    }
  }

  room.items = keptItems;
  room.lastUpdated = Date.now();
  saveDb();

  broadcastToRoom(roomId, 'items_batch_deleted', { deletedIds: itemIds });
  res.json({ success: true, count: deletedItems.length, message: `${deletedItems.length} مورد با موفقیت حذف شد` });
});

// 6.2 Batch Actions: Change category for multiple items
app.post('/api/rooms/:roomId/batch-category', (req: Request, res: Response) => {
  const roomId = String(req.params.roomId);
  const room = getOrCreateRoom(roomId);

  if (!checkRoomAuth(room, req)) {
    res.status(403).json({ error: 'اتاق قفل است. لطفا ابتدا رمز عبور را وارد کنید.' });
    return;
  }

  const { itemIds, categoryId } = req.body;
  if (!Array.isArray(itemIds) || itemIds.length === 0) {
    res.status(400).json({ error: 'لیست شناسه‌های موارد ارسال نشده است' });
    return;
  }

  const idSet = new Set(itemIds);
  let updatedCount = 0;

  for (const item of room.items) {
    if (idSet.has(item.id)) {
      item.categoryId = categoryId || undefined;
      updatedCount++;
    }
  }

  room.lastUpdated = Date.now();
  saveDb();

  broadcastToRoom(roomId, 'items_batch_updated', { itemIds, categoryId });
  res.json({ success: true, count: updatedCount, message: `دسته‌بندی ${updatedCount} مورد با موفقیت تغییر یافت` });
});

// 6.3 Room Auto-Expiry / Retention Configuration
app.post('/api/rooms/:roomId/retention', (req: Request, res: Response) => {
  const roomId = String(req.params.roomId);
  const room = getOrCreateRoom(roomId);

  if (!checkRoomAuth(room, req)) {
    res.status(403).json({ error: 'اتاق قفل است. لطفا ابتدا رمز عبور را وارد کنید.' });
    return;
  }

  const rawHours = Number(req.body.retentionHours);
  const retentionHours = isNaN(rawHours) || rawHours < 0 ? 0 : rawHours;

  room.retentionHours = retentionHours;
  room.lastUpdated = Date.now();
  saveDb();

  // If retention is enabled, immediately purge any expired items
  if (retentionHours > 0) {
    purgeExpiredItems();
  }

  broadcastToRoom(roomId, 'room_retention_changed', { retentionHours });
  res.json({
    success: true,
    retentionHours,
    message: retentionHours > 0
      ? `پاکسازی خودکار فایل‌ها بعد از ${retentionHours >= 24 ? Math.round(retentionHours / 24) + ' روز' : retentionHours + ' ساعت'} فعال شد`
      : 'پاکسازی خودکار غیرفعال شد (نگهداری دائمی فایل‌ها)'
  });
});

// 7. Bulk Export: Download room archive (files + interactive offline HTML viewer + Markdown + JSON backup)
function formatFileSize(bytes?: number): string {
  if (!bytes || bytes <= 0) return '۰ بایت';
  const k = 1024;
  const sizes = ['بایت', 'کیلوبایت', 'مگابایت', 'گیگابایت'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
}

function escapeHtml(text?: string): string {
  if (!text) return '';
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

function generateOfflineHtml(room: RoomData, roomId: string, exportDate: Date, fileMapping: Record<string, string>): string {
  const dateFormatted = exportDate.toLocaleString('fa-IR', {
    dateStyle: 'full',
    timeStyle: 'medium',
  });
  const totalCount = room.items.length;
  const fileCount = room.items.filter((it) => it.type === 'file').length;
  const textCount = room.items.filter((it) => it.type === 'text').length;
  const linkCount = room.items.filter((it) => it.type === 'link').length;

  const categoryMap = new Map(room.categories.map((c) => [c.id, c]));

  const itemRows = room.items.map((item, idx) => {
    const cat = item.categoryId ? categoryMap.get(item.categoryId) : undefined;
    const catName = cat ? cat.name : 'دسته‌بندی نشده';
    const itemDate = new Date(item.createdAt).toLocaleString('fa-IR', {
      dateStyle: 'short',
      timeStyle: 'short',
    });
    const deviceName = item.senderDevice === 'mobile' ? 'گوشی موبایل' : 'رایانه و وب';

    let contentHtml = '';
    let badgeType = '';
    let badgeClass = '';

    if (item.type === 'file') {
      badgeType = 'فایل پیوست';
      badgeClass = 'badge-file';
      const diskName = fileMapping[item.id] || item.fileName || 'file';
      const isImg = item.fileMime?.startsWith('image/') || /\.(jpg|jpeg|png|gif|webp|svg)$/i.test(item.fileName || '');
      
      contentHtml = `
        <div class="file-box">
          <div class="file-info">
            <span class="file-name">${escapeHtml(item.fileName || 'فایل')}</span>
            <span class="file-size">${formatFileSize(item.fileSize)}</span>
          </div>
          <div class="file-actions">
            <a href="files/${encodeURIComponent(diskName)}" class="btn-download" download="${escapeHtml(item.fileName || 'file')}">
              <span>دریافت فایل</span>
            </a>
            ${isImg ? `<a href="files/${encodeURIComponent(diskName)}" target="_blank" class="btn-view">مشاهده تصویر</a>` : ''}
          </div>
          ${isImg ? `<div class="img-preview"><img src="files/${encodeURIComponent(diskName)}" alt="${escapeHtml(item.fileName || '')}" loading="lazy" /></div>` : ''}
          ${item.content ? `<div class="file-note"><strong>توضیحات:</strong> ${escapeHtml(item.content)}</div>` : ''}
        </div>
      `;
    } else if (item.type === 'link') {
      badgeType = 'پیوند وب';
      badgeClass = 'badge-link';
      contentHtml = `
        <div class="link-box">
          <div class="link-url ltr"><a href="${escapeHtml(item.content)}" target="_blank" rel="noopener noreferrer">${escapeHtml(item.content)}</a></div>
          <a href="${escapeHtml(item.content)}" target="_blank" rel="noopener noreferrer" class="btn-link">باز کردن پیوند</a>
        </div>
      `;
    } else {
      badgeType = 'یادداشت متنی';
      badgeClass = 'badge-text';
      contentHtml = `
        <div class="text-box">
          <pre>${escapeHtml(item.content)}</pre>
        </div>
      `;
    }

    return `
      <article class="item-card" data-type="${item.type}" data-query="${escapeHtml((item.content || '') + ' ' + (item.fileName || '') + ' ' + catName).toLowerCase()}">
        <header class="card-header">
          <div class="header-tags">
            <span class="badge ${badgeClass}">${badgeType}</span>
            <span class="badge badge-cat">${escapeHtml(catName)}</span>
          </div>
          <div class="header-meta">
            <span class="meta-device">${deviceName}</span>
            <span class="meta-date">${itemDate}</span>
          </div>
        </header>
        <div class="card-body">
          ${contentHtml}
        </div>
      </article>
    `;
  }).join('\n');

  return `<!DOCTYPE html>
<html lang="fa" dir="rtl">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>خروجی کامل اتاق #${escapeHtml(roomId)} - رابط اهورایی</title>
  <style>
    :root {
      --primary: #0284c7;
      --primary-dark: #0369a1;
      --bg: #f8fafc;
      --card-bg: #ffffff;
      --text: #0f172a;
      --muted: #64748b;
      --border: #e2e8f0;
      --shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.05), 0 2px 4px -2px rgba(0, 0, 0, 0.05);
    }
    * {
      box-sizing: border-box;
      margin: 0;
      padding: 0;
      font-family: 'Vazirmatn', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Tahoma, sans-serif;
    }
    body {
      background-color: var(--bg);
      color: var(--text);
      line-height: 1.6;
      padding: 24px 16px;
      direction: rtl;
    }
    .container {
      max-width: 900px;
      margin: 0 auto;
    }
    header.main-header {
      background: linear-gradient(135deg, #0284c7 0%, #4f46e5 100%);
      color: #fff;
      padding: 32px 24px;
      border-radius: 20px;
      margin-bottom: 24px;
      box-shadow: 0 10px 25px -5px rgba(2, 132, 199, 0.3);
    }
    .header-title {
      font-size: 24px;
      font-weight: 800;
      margin-bottom: 8px;
    }
    .header-sub {
      font-size: 13px;
      opacity: 0.9;
    }
    .stats-bar {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(130px, 1fr));
      gap: 12px;
      margin-top: 20px;
      padding-top: 16px;
      border-top: 1px solid rgba(255, 255, 255, 0.2);
    }
    .stat-box {
      background: rgba(255, 255, 255, 0.12);
      backdrop-filter: blur(8px);
      padding: 10px 14px;
      border-radius: 12px;
      text-align: center;
    }
    .stat-val {
      font-size: 20px;
      font-weight: 800;
    }
    .stat-lbl {
      font-size: 11px;
      opacity: 0.85;
    }
    .search-panel {
      background: var(--card-bg);
      padding: 14px 18px;
      border-radius: 16px;
      border: 1px solid var(--border);
      margin-bottom: 20px;
      display: flex;
      gap: 12px;
      align-items: center;
      box-shadow: var(--shadow);
    }
    .search-input {
      flex: 1;
      padding: 10px 14px;
      border: 1px solid var(--border);
      border-radius: 10px;
      font-size: 13px;
      outline: none;
      background: #f1f5f9;
      color: var(--text);
    }
    .search-input:focus {
      border-color: var(--primary);
      background: #fff;
    }
    .filter-btn {
      padding: 8px 14px;
      background: #f1f5f9;
      border: 1px solid var(--border);
      border-radius: 10px;
      font-size: 12px;
      font-weight: 600;
      cursor: pointer;
      color: var(--muted);
      transition: all 0.2s;
    }
    .filter-btn.active, .filter-btn:hover {
      background: var(--primary);
      color: #fff;
      border-color: var(--primary);
    }
    .feed {
      display: flex;
      flex-direction: column;
      gap: 14px;
    }
    .item-card {
      background: var(--card-bg);
      border-radius: 16px;
      border: 1px solid var(--border);
      padding: 18px;
      box-shadow: var(--shadow);
      transition: transform 0.15s ease;
    }
    .card-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 12px;
      flex-wrap: wrap;
      gap: 8px;
    }
    .header-tags {
      display: flex;
      gap: 6px;
      align-items: center;
    }
    .badge {
      font-size: 11px;
      font-weight: 700;
      padding: 3px 9px;
      border-radius: 8px;
    }
    .badge-file { background: #e0f2fe; color: #0369a1; }
    .badge-link { background: #fef3c7; color: #b45309; }
    .badge-text { background: #f1f5f9; color: #334155; }
    .badge-cat { background: #eef2ff; color: #4338ca; }
    .header-meta {
      font-size: 11px;
      color: var(--muted);
      display: flex;
      gap: 12px;
    }
    .text-box pre {
      white-space: pre-wrap;
      word-break: break-word;
      font-size: 13px;
      line-height: 1.7;
      color: #1e293b;
    }
    .link-box {
      background: #f8fafc;
      border: 1px solid var(--border);
      padding: 12px 16px;
      border-radius: 12px;
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 12px;
      flex-wrap: wrap;
    }
    .link-url {
      font-size: 13px;
      word-break: break-all;
    }
    .ltr {
      direction: ltr;
      text-align: left;
    }
    .btn-link, .btn-download, .btn-view {
      display: inline-flex;
      align-items: center;
      padding: 6px 14px;
      font-size: 12px;
      font-weight: 700;
      text-decoration: none;
      border-radius: 8px;
      cursor: pointer;
      background: var(--primary);
      color: #fff;
    }
    .btn-view {
      background: #4f46e5;
    }
    .file-box {
      background: #f8fafc;
      border: 1px solid var(--border);
      padding: 14px;
      border-radius: 12px;
    }
    .file-info {
      display: flex;
      justify-content: space-between;
      font-size: 13px;
      font-weight: 700;
      margin-bottom: 10px;
    }
    .file-actions {
      display: flex;
      gap: 8px;
      margin-bottom: 8px;
    }
    .img-preview {
      margin-top: 10px;
      border-radius: 10px;
      overflow: hidden;
      max-width: 400px;
      border: 1px solid var(--border);
    }
    .img-preview img {
      width: 100%;
      height: auto;
      display: block;
    }
    .file-note {
      margin-top: 8px;
      font-size: 12px;
      color: var(--muted);
      border-top: 1px dashed var(--border);
      padding-top: 6px;
    }
    footer.main-footer {
      text-align: center;
      margin-top: 36px;
      font-size: 12px;
      color: var(--muted);
      border-top: 1px solid var(--border);
      padding-top: 16px;
    }
  </style>
</head>
<body>
  <div class="container">
    <header class="main-header">
      <h1 class="header-title">خروجی کامل اتاق #${escapeHtml(roomId)}</h1>
      <p class="header-sub">تهیه شده در: ${dateFormatted} | سامانه رابط اهورایی</p>
      
      <div class="stats-bar">
        <div class="stat-box">
          <div class="stat-val">${totalCount}</div>
          <div class="stat-lbl">کل اقلام</div>
        </div>
        <div class="stat-box">
          <div class="stat-val">${fileCount}</div>
          <div class="stat-lbl">فایل پیوست</div>
        </div>
        <div class="stat-box">
          <div class="stat-val">${textCount}</div>
          <div class="stat-lbl">یادداشت متنی</div>
        </div>
        <div class="stat-box">
          <div class="stat-val">${linkCount}</div>
          <div class="stat-lbl">پیوند وب</div>
        </div>
      </div>
    </header>

    <div class="search-panel">
      <input type="text" id="offlineSearch" class="search-input" placeholder="جستجو در این آرشیو (نام فایل، متن، دسته‌بندی)...">
      <button class="filter-btn active" data-filter="all">همه</button>
      <button class="filter-btn" data-filter="file">فایل‌ها</button>
      <button class="filter-btn" data-filter="text">متن‌ها</button>
      <button class="filter-btn" data-filter="link">لینک‌ها</button>
    </div>

    <main class="feed" id="feedContainer">
      ${itemRows || '<div style="text-align:center;padding:40px;color:#64748b;">این اتاق در زمان خروجی خالی بوده است.</div>'}
    </main>

    <footer class="main-footer">
      <p>رابط اهورایی • طراحی و توسعه توسط استودیو اهورایی ❤️ • ahourai.ir</p>
    </footer>
  </div>

  <script>
    const searchInput = document.getElementById('offlineSearch');
    const filterBtns = document.querySelectorAll('.filter-btn');
    const cards = document.querySelectorAll('.item-card');

    let currentFilter = 'all';

    function filterCards() {
      const q = (searchInput.value || '').trim().toLowerCase();
      cards.forEach(card => {
        const itemType = card.getAttribute('data-type');
        const itemQuery = card.getAttribute('data-query') || '';
        
        const matchesFilter = currentFilter === 'all' || itemType === currentFilter;
        const matchesQuery = !q || itemQuery.includes(q);

        if (matchesFilter && matchesQuery) {
          card.style.display = '';
        } else {
          card.style.display = 'none';
        }
      });
    }

    searchInput.addEventListener('input', filterCards);

    filterBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        filterBtns.forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        currentFilter = btn.getAttribute('data-filter') || 'all';
        filterCards();
      });
    });
  </script>
</body>
</html>`;
}

function generateMarkdown(room: RoomData, roomId: string, exportDate: Date): string {
  const dateFormatted = exportDate.toLocaleString('fa-IR', {
    dateStyle: 'full',
    timeStyle: 'medium',
  });

  const categoryMap = new Map(room.categories.map((c) => [c.id, c.name]));

  let md = `# گزارش و خروجی محتوای اتاق #${roomId}\n\n`;
  md += `**تاریخ استخراج:** ${dateFormatted}\n`;
  md += `**تعداد کل موارد:** ${room.items.length}\n\n`;
  md += `---\n\n`;

  room.items.forEach((item, idx) => {
    const catName = (item.categoryId && categoryMap.get(item.categoryId)) || 'دسته‌بندی نشده';
    const itemDate = new Date(item.createdAt).toLocaleString('fa-IR');
    const device = item.senderDevice === 'mobile' ? 'گوشی موبایل' : 'رایانه';

    md += `### ${idx + 1}. [${item.type.toUpperCase()}] ${catName} (${itemDate} - ${device})\n\n`;

    if (item.type === 'file') {
      md += `- **نام فایل:** \`${item.fileName || 'نامشخص'}\`\n`;
      md += `- **اندازه:** ${formatFileSize(item.fileSize)}\n`;
      md += `- **مسیر محلی:** \`./files/${item.fileName || item.storedFileName}\`\n`;
      if (item.content) {
        md += `- **توضیحات:** ${item.content}\n`;
      }
    } else if (item.type === 'link') {
      md += `- **پیوند:** [${item.content}](${item.content})\n`;
    } else {
      md += `${item.content}\n`;
    }

    md += `\n---\n\n`;
  });

  return md;
}

app.get('/api/rooms/:roomId/export', (req: Request, res: Response) => {
  const roomId = String(req.params.roomId);
  const room = getOrCreateRoom(roomId);

  if (!checkRoomAuth(room, req)) {
    res.status(403).json({ error: 'اتاق قفل است. لطفا ابتدا رمز عبور را وارد کنید.' });
    return;
  }

  const exportDate = new Date();
  const dateStr = exportDate.toISOString().slice(0, 10);
  const safeFilename = `ahourai-room-${roomId}-${dateStr}.zip`;

  res.setHeader('Content-Type', 'application/zip');
  res.setHeader('Content-Disposition', `attachment; filename="${safeFilename}"; filename*=UTF-8''${encodeURIComponent(safeFilename)}`);

  const archive = new ZipArchive({
    zlib: { level: 6 },
  });

  archive.on('error', (err: any) => {
    console.error('Archiver error:', err);
    if (!res.headersSent) {
      res.status(500).json({ error: 'خطا در ایجاد فایل زیپ خروجی' });
    }
  });

  archive.pipe(res);

  // Map each item ID to its filename inside the zip files/ folder
  const fileMapping: Record<string, string> = {};
  const usedNames = new Set<string>();

  for (const item of room.items) {
    if (item.storedFileName) {
      const filePath = path.join(UPLOAD_DIR, item.storedFileName);
      if (fs.existsSync(filePath)) {
        let entryName = item.fileName || item.storedFileName;
        if (usedNames.has(entryName)) {
          const ext = path.extname(entryName);
          const base = path.basename(entryName, ext);
          entryName = `${base}_${item.id.slice(-4)}${ext}`;
        }
        usedNames.add(entryName);
        fileMapping[item.id] = entryName;
        archive.file(filePath, { name: `files/${entryName}` });
      }
    }
  }

  // 1. Interactive Offline HTML Viewer
  const htmlDoc = generateOfflineHtml(room, roomId, exportDate, fileMapping);
  archive.append(htmlDoc, { name: 'index.html' });

  // 2. Markdown Summary
  const mdDoc = generateMarkdown(room, roomId, exportDate);
  archive.append(mdDoc, { name: 'notes.md' });

  // 3. Raw JSON database backup
  const jsonBackup = JSON.stringify(
    {
      version: '2.0',
      exportedAt: exportDate.toISOString(),
      roomId,
      categories: room.categories,
      items: room.items,
    },
    null,
    2
  );
  archive.append(jsonBackup, { name: 'room_data.json' });

  archive.finalize();
});

// Health endpoint
app.get('/api/health', (_req: Request, res: Response) => {
  res.json({ status: 'ok', time: Date.now() });
});

// API Error Handler - Guarantees API errors are always returned as JSON
app.use('/api', (err: any, _req: Request, res: Response, _next: any) => {
  console.error('API Error:', err);
  res.status(err.status || 500).json({
    error: err.message || 'خطای غیرمنتظره در سرور رخ داد',
  });
});

// API 404 Handler - Guarantees unknown API routes return JSON 404, never index.html
app.all('/api/*', (_req: Request, res: Response) => {
  res.status(404).json({ error: 'آدرس API مورد نظر یافت نشد' });
});

// Production vs Development handler
async function startServer() {
  const distCandidate = path.join(APP_ROOT, 'dist');
  const hasBuiltDist = fs.existsSync(path.join(distCandidate, 'index.html'));

  if (!isProd) {
    try {
      // Development: Dynamically import Vite so production hosts without devDependencies never fail
      const { createServer: createViteServer } = await import('vite');
      const vite = await createViteServer({
        server: { middlewareMode: true },
        appType: 'spa',
      });
      app.use(vite.middlewares);
      app.use('*', async (req: Request, res: Response, next) => {
        const url = req.originalUrl;
        try {
          const indexPath = path.resolve(APP_ROOT, 'index.html');
          let template = fs.readFileSync(indexPath, 'utf-8');
          template = await vite.transformIndexHtml(url, template);
          res.status(200).set({ 'Content-Type': 'text/html' }).end(template);
        } catch (e) {
          vite.ssrFixStacktrace(e as Error);
          next(e);
        }
      });
    } catch (viteErr) {
      console.warn('Vite dev server unavailable, falling back to static dist build:', viteErr);
      if (hasBuiltDist) {
        app.use(express.static(distCandidate));
        app.get('*', (_req: Request, res: Response) => {
          res.sendFile(path.join(distCandidate, 'index.html'));
        });
      }
    }
  } else {
    // Production: serve public assets & built static assets
    const pubPath = path.join(APP_ROOT, 'public');
    if (fs.existsSync(pubPath)) {
      app.use(express.static(pubPath));
    }
    const distPath = hasBuiltDist
      ? distCandidate
      : typeof __dirname !== 'undefined' && fs.existsSync(path.join(__dirname, 'index.html'))
      ? __dirname
      : distCandidate;
    app.use(express.static(distPath));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  if (typeof PORT === 'string' && isNaN(Number(PORT))) {
    app.listen(PORT, () => {
      console.log(`🚀 Ahourai Server running on socket ${PORT}`);
    });
  } else {
    const portNum = Number(PORT) || 3000;
    app.listen(portNum, '0.0.0.0', () => {
      console.log(`🚀 Ahourai Server running on port ${portNum}`);
    });
  }
}

startServer();
