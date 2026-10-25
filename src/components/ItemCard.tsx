import React, { useState, useRef } from 'react';
import { SharedItem, Category } from '../types';
import { formatBytes, formatTimeAgo, isRtlText, copyToClipboard } from '../utils/helpers';
import { MarkdownRenderer } from '../utils/markdown';

interface ItemCardProps {
  item: SharedItem;
  categories: Category[];
  onDelete: (id: string) => void;
  onPreviewFile: (fileUrl: string, fileName: string, fileMime?: string) => void;
  onUpdateItem?: (id: string, updates: { content?: string; fileName?: string; categoryId?: string }) => Promise<void>;
  isSelected?: boolean;
  onToggleSelect?: (id: string) => void;
  isSelectionMode?: boolean;
}

export const ItemCard: React.FC<ItemCardProps> = ({
  item,
  categories,
  onDelete,
  onPreviewFile,
  onUpdateItem,
  isSelected = false,
  onToggleSelect,
  isSelectionMode = false,
}) => {
  const [copied, setCopied] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);
  const [playbackRate, setPlaybackRate] = useState<number>(1);

  // Edit State
  const [isEditing, setIsEditing] = useState(false);
  const [editContent, setEditContent] = useState(item.content || '');
  const [editFileName, setEditFileName] = useState(item.fileName || '');
  const [editCategoryId, setEditCategoryId] = useState<string | undefined>(item.categoryId);
  const [isSavingEdit, setIsSavingEdit] = useState(false);

  const audioRef = useRef<HTMLAudioElement>(null);

  const handleCopyText = async (text: string) => {
    const ok = await copyToClipboard(text);
    if (ok) {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleCopyDirectFileLink = async (fileUrl: string) => {
    const fullUrl = `${window.location.origin}${fileUrl}`;
    const ok = await copyToClipboard(fullUrl);
    if (ok) {
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2000);
    }
  };

  const handleDelete = (e: React.MouseEvent) => {
    e.stopPropagation();
    setIsDeleting(true);
    onDelete(item.id);
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!onUpdateItem) return;
    setIsSavingEdit(true);
    try {
      await onUpdateItem(item.id, {
        content: editContent,
        fileName: item.type === 'file' ? editFileName.trim() : undefined,
        categoryId: editCategoryId || undefined,
      });
      setIsEditing(false);
    } finally {
      setIsSavingEdit(false);
    }
  };

  const handlePlaybackRateChange = () => {
    const rates = [1, 1.5, 2];
    const nextRate = rates[(rates.indexOf(playbackRate) + 1) % rates.length];
    setPlaybackRate(nextRate);
    if (audioRef.current) {
      audioRef.current.playbackRate = nextRate;
    }
  };

  const itemCategory = categories.find((c) => c.id === item.categoryId);
  const textIsRtl = item.content ? isRtlText(item.content) : true;
  const isLongText = (item.content || '').length > 220;

  // File type detection
  const fileNameLower = (item.fileName || '').toLowerCase();
  const fileMimeLower = (item.fileMime || '').toLowerCase();

  const isImage =
    item.type === 'file' &&
    (fileMimeLower.startsWith('image/') ||
      fileNameLower.endsWith('.png') ||
      fileNameLower.endsWith('.jpg') ||
      fileNameLower.endsWith('.jpeg') ||
      fileNameLower.endsWith('.svg') ||
      fileNameLower.endsWith('.webp') ||
      fileNameLower.endsWith('.gif'));

  const isPdf =
    item.type === 'file' &&
    (fileMimeLower.includes('pdf') || fileNameLower.endsWith('.pdf'));

  const isVideo =
    item.type === 'file' &&
    (fileMimeLower.startsWith('video/') ||
      fileNameLower.endsWith('.mp4') ||
      fileNameLower.endsWith('.webm') ||
      fileNameLower.endsWith('.mov'));

  const isAudio =
    item.type === 'file' &&
    (fileMimeLower.startsWith('audio/') ||
      fileNameLower.endsWith('.mp3') ||
      fileNameLower.endsWith('.wav') ||
      fileNameLower.endsWith('.ogg') ||
      fileNameLower.endsWith('.m4a') ||
      (fileNameLower.endsWith('.webm') && (fileMimeLower.includes('audio') || fileNameLower.startsWith('voice_'))));

  const isZip =
    item.type === 'file' &&
    (fileMimeLower.includes('zip') ||
      fileMimeLower.includes('tar') ||
      fileMimeLower.includes('rar') ||
      fileNameLower.endsWith('.zip') ||
      fileNameLower.endsWith('.rar') ||
      fileNameLower.endsWith('.7z'));

  const isPreviewable = isImage || isPdf || isVideo || isAudio || fileNameLower.endsWith('.txt') || fileNameLower.endsWith('.json') || fileNameLower.endsWith('.md');

  // Check if content has Markdown tags
  const hasMarkdown = item.content && /(^#|\*\*|\*|`|\[.*\]\(.*\)|\n-\s*\[|\n[-*]\s+|\n\d+\.\s+|> )/m.test(item.content);

  return (
    <article
      onClick={() => {
        if (isSelectionMode && onToggleSelect) {
          onToggleSelect(item.id);
        }
      }}
      className={`rounded-2xl p-4 sm:p-5 border transition-all duration-200 group relative ${
        isSelected
          ? 'bg-indigo-50/40 border-indigo-500 ring-2 ring-indigo-500/20 shadow-sm'
          : 'bg-white border-slate-200/90 shadow-2xs hover:shadow-md'
      } ${isDeleting ? 'opacity-30 pointer-events-none' : ''}`}
    >
      {/* Category indicator line */}
      <div
        className={`absolute right-0 top-3 bottom-3 w-1 rounded-l-full ${
          itemCategory?.color === 'blue'
            ? 'bg-blue-500'
            : itemCategory?.color === 'emerald'
            ? 'bg-emerald-500'
            : itemCategory?.color === 'purple'
            ? 'bg-purple-500'
            : itemCategory?.color === 'amber'
            ? 'bg-amber-500'
            : itemCategory?.color === 'rose'
            ? 'bg-rose-500'
            : item.type === 'link'
            ? 'bg-sky-500'
            : item.type === 'file'
            ? 'bg-indigo-500'
            : 'bg-teal-500'
        }`}
      />

      {/* Top Meta Bar */}
      <div className="flex items-center justify-between mb-2.5">
        <div className="flex items-center gap-2 flex-wrap">
          {/* Multi-Select Checkbox */}
          {onToggleSelect && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onToggleSelect(item.id);
              }}
              className={`w-5 h-5 rounded-lg border flex items-center justify-center transition-all cursor-pointer ${
                isSelected
                  ? 'bg-indigo-600 border-indigo-600 text-white shadow-xs'
                  : 'border-slate-300 bg-white hover:border-indigo-400 text-transparent opacity-80 group-hover:opacity-100'
              }`}
              title={isSelected ? 'لغو انتخاب' : 'انتخاب مورد'}
            >
              <span className="material-symbols-outlined text-[13px] font-bold">check</span>
            </button>
          )}

          {/* Category Tag */}
          {itemCategory ? (
            <span
              className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full border ${
                itemCategory.color === 'blue'
                  ? 'bg-blue-50 text-blue-700 border-blue-200/70'
                  : itemCategory.color === 'emerald'
                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200/70'
                  : itemCategory.color === 'purple'
                  ? 'bg-purple-50 text-purple-700 border-purple-200/70'
                  : itemCategory.color === 'amber'
                  ? 'bg-amber-50 text-amber-700 border-amber-200/70'
                  : itemCategory.color === 'rose'
                  ? 'bg-rose-50 text-rose-700 border-rose-200/70'
                  : 'bg-indigo-50 text-indigo-700 border-indigo-200/70'
              }`}
            >
              {itemCategory.name}
            </span>
          ) : (
            <span
              className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full border ${
                item.type === 'link'
                  ? 'bg-sky-50 text-sky-700 border-sky-200/70'
                  : isAudio
                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200/70'
                  : item.type === 'file'
                  ? 'bg-indigo-50 text-indigo-700 border-indigo-200/70'
                  : 'bg-teal-50 text-teal-700 border-teal-200/70'
              }`}
            >
              {item.type === 'link'
                ? 'پیوند وب'
                : isAudio
                ? 'پیام صوتی'
                : item.type === 'file'
                ? 'فایل پیوست'
                : 'یادداشت متنی'}
            </span>
          )}

          <span className="text-slate-300">·</span>

          {/* Sender Device Icon & Label */}
          <span
            className="flex items-center gap-1 text-[11px] font-medium text-slate-500"
            title={item.senderDevice === 'mobile' ? 'ارسال شده از گوشی' : 'ارسال شده از کامپیوتر'}
          >
            <span className="material-symbols-outlined text-sm text-slate-400">
              {item.senderDevice === 'mobile' ? 'smartphone' : 'laptop_mac'}
            </span>
            <span>{item.senderDevice === 'mobile' ? 'گوشی' : 'سیستم'}</span>
          </span>

          <span className="text-slate-300">·</span>

          {/* Timestamp */}
          <span className="text-[11px] text-slate-400 font-mono tabular-nums">
            {formatTimeAgo(item.createdAt)}
          </span>

          {item.lastEditedAt && (
            <span
              className="text-[10px] text-amber-700 bg-amber-50 px-1.5 py-0.5 rounded border border-amber-200/60 font-semibold"
              title={`ویرایش شده در ${formatTimeAgo(item.lastEditedAt)}`}
            >
              ویرایش‌شده
            </span>
          )}

          {hasMarkdown && item.type === 'text' && (
            <span className="text-[10px] bg-slate-100 text-slate-600 px-1.5 py-0.2 rounded border border-slate-200 font-mono">
              Markdown
            </span>
          )}
        </div>

        {/* Action Buttons: Edit & Delete */}
        <div className="flex items-center gap-0.5 opacity-80 group-hover:opacity-100 transition-opacity">
          {onUpdateItem && !isEditing && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setEditContent(item.content || '');
                setEditFileName(item.fileName || '');
                setEditCategoryId(item.categoryId);
                setIsEditing(true);
              }}
              className="text-slate-400 hover:text-indigo-600 p-1.5 rounded-lg hover:bg-indigo-50 transition-colors cursor-pointer"
              title="ویرایش این مورد"
            >
              <span className="material-symbols-outlined text-base">edit</span>
            </button>
          )}

          <button
            onClick={handleDelete}
            className="text-slate-400 hover:text-rose-600 p-1.5 rounded-lg hover:bg-rose-50 transition-colors cursor-pointer"
            title="حذف این مورد"
          >
            <span className="material-symbols-outlined text-base">delete</span>
          </button>
        </div>
      </div>

      {/* Inline Editor if isEditing */}
      {isEditing ? (
        <form onSubmit={handleSaveEdit} className="space-y-3 pt-2 text-right">
          {item.type === 'file' && (
            <div className="space-y-1">
              <label className="text-[11px] font-bold text-slate-700 block">نام فایل:</label>
              <input
                type="text"
                value={editFileName}
                onChange={(e) => setEditFileName(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5 text-xs text-slate-900 focus:outline-none focus:border-indigo-500 font-mono ltr-text"
                dir="ltr"
              />
            </div>
          )}

          <div className="space-y-1">
            <label className="text-[11px] font-bold text-slate-700 block">
              {item.type === 'file' ? 'یادداشت یا توضیحات پیوست:' : 'متن یا محتوا:'}
            </label>
            <textarea
              value={editContent}
              onChange={(e) => setEditContent(e.target.value)}
              className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs text-slate-900 focus:outline-none focus:border-indigo-500 min-h-20 leading-relaxed font-sans"
              placeholder={item.type === 'file' ? 'یادداشت یا توضیحات فایل (اختیاری)...' : 'متن جدید...'}
            />
          </div>

          <div className="flex items-center justify-between flex-wrap gap-2 pt-2 border-t border-slate-100">
            <select
              value={editCategoryId || ''}
              onChange={(e) => setEditCategoryId(e.target.value || undefined)}
              className="bg-slate-50 border border-slate-200 rounded-xl px-2.5 py-1.5 text-xs text-slate-700 font-medium focus:outline-none focus:border-indigo-500"
            >
              <option value="">دسته‌بندی (پیش‌فرض)</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setIsEditing(false)}
                className="px-3 py-1.5 text-xs font-semibold text-slate-500 hover:text-slate-800 hover:bg-slate-100 rounded-xl transition cursor-pointer"
              >
                انصراف
              </button>
              <button
                type="submit"
                disabled={isSavingEdit}
                className="flex items-center gap-1 bg-gradient-to-r from-sky-600 to-indigo-600 hover:from-sky-700 hover:to-indigo-700 text-white px-3.5 py-1.5 rounded-xl text-xs font-bold transition shadow-2xs active:scale-95 cursor-pointer disabled:opacity-50"
              >
                <span className="material-symbols-outlined text-sm">check</span>
                <span>{isSavingEdit ? 'در حال ذخیره...' : 'ذخیره تغییرات'}</span>
              </button>
            </div>
          </div>
        </form>
      ) : (
        <>
          {/* Content Area */}
          {/* 1. TEXT */}
          {item.type === 'text' && item.content && (
            <div className="pt-0.5">
              <div
                className={`text-slate-800 leading-relaxed select-all ${
                  textIsRtl ? 'rtl-text' : 'ltr-text font-mono text-xs'
                } ${!isExpanded && isLongText ? 'max-h-28 overflow-hidden relative' : ''}`}
              >
            <MarkdownRenderer content={item.content} />
            {!isExpanded && isLongText && (
              <div className="absolute inset-x-0 bottom-0 h-10 bg-gradient-to-t from-white to-transparent pointer-events-none" />
            )}
          </div>

          {isLongText && (
            <button
              onClick={() => setIsExpanded(!isExpanded)}
              className="text-xs text-indigo-600 hover:text-indigo-800 font-bold mt-1.5 block cursor-pointer transition"
            >
              {isExpanded ? 'بستن متن' : 'مشاهده کامل متن...'}
            </button>
          )}

          <div className="mt-3 flex justify-end">
            <button
              onClick={() => handleCopyText(item.content!)}
              className="flex items-center gap-1.5 text-xs text-slate-500 hover:text-indigo-600 transition-colors font-semibold cursor-pointer px-2.5 py-1 rounded-lg hover:bg-slate-50"
            >
              <span className="material-symbols-outlined text-sm">
                {copied ? 'check' : 'content_copy'}
              </span>
              <span>{copied ? 'کپی شد!' : 'کپی متن'}</span>
            </button>
          </div>
        </div>
      )}

      {/* 2. LINK */}
      {item.type === 'link' && item.content && (
        <div>
          <div className="flex items-start gap-3 bg-sky-50/70 p-3.5 rounded-xl border border-sky-100">
            <span className="material-symbols-outlined text-sky-600 text-2xl mt-0.5 shrink-0">
              link
            </span>
            <div className="overflow-hidden flex-1 min-w-0">
              <h4 className="text-xs font-bold text-sky-950 truncate">
                پیوند وب اشتراک‌گذاری شده
              </h4>
              <a
                href={item.content}
                target="_blank"
                rel="noopener noreferrer"
                className="text-xs text-sky-700 truncate block hover:underline ltr-text font-mono mt-1"
                dir="ltr"
              >
                {item.content}
              </a>
            </div>
          </div>

          <div className="mt-3 flex justify-end gap-3">
            <button
              onClick={() => handleCopyText(item.content!)}
              className="flex items-center gap-1.5 text-xs text-slate-500 hover:text-sky-700 transition-colors font-semibold cursor-pointer px-2 py-1 rounded-lg hover:bg-slate-50"
            >
              <span className="material-symbols-outlined text-sm">
                {copied ? 'check' : 'content_copy'}
              </span>
              <span>{copied ? 'کپی شد!' : 'کپی پیوند'}</span>
            </button>

            <a
              href={item.content}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-1 text-xs text-sky-700 hover:text-sky-900 font-bold px-2 py-1"
            >
              <span>باز کردن پیوند</span>
              <span className="material-symbols-outlined text-sm">open_in_new</span>
            </a>
          </div>
        </div>
      )}

      {/* 3. FILE / IMAGE / AUDIO */}
      {item.type === 'file' && (
        <div className="flex flex-col gap-2.5">
          {/* Optional Caption / Note attached with the file */}
          {item.content && item.content.trim() && (
            <div className="bg-slate-50/90 border border-slate-200/80 rounded-xl p-3">
              <div className="flex items-center justify-between mb-1">
                <span className="text-[11px] font-bold text-slate-700 flex items-center gap-1">
                  <span className="material-symbols-outlined text-xs text-indigo-500">notes</span>
                  <span>توضیحات همراه فایل:</span>
                </span>
                <button
                  onClick={() => handleCopyText(item.content!)}
                  className="flex items-center gap-1 text-[11px] text-slate-500 hover:text-indigo-600 transition-colors cursor-pointer"
                  title="کپی متن توضیحات"
                >
                  <span className="material-symbols-outlined text-xs">
                    {copied ? 'check' : 'content_copy'}
                  </span>
                  <span>{copied ? 'کپی شد' : 'کپی متن'}</span>
                </button>
              </div>
              <div
                className={`text-slate-800 leading-relaxed select-all ${
                  textIsRtl ? 'rtl-text' : 'ltr-text font-mono'
                } ${!isExpanded && isLongText ? 'max-h-24 overflow-hidden' : ''}`}
              >
                <MarkdownRenderer content={item.content} />
              </div>
              {isLongText && (
                <button
                  onClick={() => setIsExpanded(!isExpanded)}
                  className="text-[11px] text-indigo-600 hover:underline font-bold mt-1.5 block cursor-pointer"
                >
                  {isExpanded ? 'بستن متن' : 'مشاهده کامل توضیحات...'}
                </button>
              )}
            </div>
          )}

          {/* Audio Player if Audio / Voice Note */}
          {isAudio && item.fileUrl && (
            <div className="bg-emerald-50/90 rounded-2xl p-3 border border-emerald-200 shadow-2xs flex flex-col sm:flex-row items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 w-full sm:w-auto">
                <div className="w-9 h-9 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0 shadow-2xs">
                  <span className="material-symbols-outlined text-lg">mic</span>
                </div>
                <div className="overflow-hidden">
                  <div className="text-xs font-bold text-emerald-950 truncate max-w-[150px] sm:max-w-[200px]">
                    {item.fileName?.startsWith('voice_') ? 'پیام صوتی ضبط شده' : item.fileName}
                  </div>
                  <div className="text-[10px] text-emerald-700 font-mono">
                    {formatBytes(item.fileSize || 0)}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2 w-full sm:w-auto justify-between sm:justify-end">
                <audio ref={audioRef} src={item.fileUrl} controls className="h-8 max-w-[240px] flex-1 sm:flex-none" />
                <button
                  type="button"
                  onClick={handlePlaybackRateChange}
                  className="px-2 py-1 rounded-lg bg-emerald-100 hover:bg-emerald-200 text-emerald-800 text-[11px] font-bold font-mono transition cursor-pointer shadow-2xs shrink-0"
                  title="تغییر سرعت پخش"
                >
                  {playbackRate}x
                </button>
              </div>
            </div>
          )}

          {/* File Download / Preview Card */}
          <div className="flex items-center gap-3 bg-slate-50/80 p-2.5 sm:p-3 rounded-xl border border-slate-200/80">
            {isImage && item.fileUrl ? (
              <img
                src={item.fileUrl}
                alt={item.fileName || 'تصویر'}
                onClick={() => onPreviewFile(item.fileUrl!, item.fileName || 'تصویر', item.fileMime)}
                className="w-12 h-12 object-cover rounded-lg border border-slate-200 cursor-pointer hover:opacity-90 hover:scale-105 transition-all shrink-0 shadow-2xs"
              />
            ) : (
              <div
                onClick={() => isPreviewable && item.fileUrl && onPreviewFile(item.fileUrl, item.fileName || 'فایل', item.fileMime)}
                className={`w-12 h-12 rounded-lg flex items-center justify-center shrink-0 shadow-2xs transition-all ${
                  isPdf
                    ? 'bg-rose-100 text-rose-600'
                    : isVideo
                    ? 'bg-purple-100 text-purple-600'
                    : isAudio
                    ? 'bg-emerald-100 text-emerald-600'
                    : isZip
                    ? 'bg-amber-100 text-amber-600'
                    : 'bg-indigo-100 text-indigo-600'
                } ${isPreviewable ? 'cursor-pointer hover:scale-105' : ''}`}
                title={isPreviewable ? 'کلیک برای پیش‌نمایش' : undefined}
              >
                <span className="material-symbols-outlined text-2xl">
                  {isPdf ? 'picture_as_pdf' : isVideo ? 'movie' : isAudio ? 'mic' : isZip ? 'folder_zip' : 'draft'}
                </span>
              </div>
            )}

            <div className="flex-1 overflow-hidden min-w-0">
              <div
                className="text-xs sm:text-sm font-semibold text-slate-900 truncate ltr-text"
                dir="ltr"
                title={item.fileName}
              >
                {item.fileName}
              </div>
              <div className="text-[11px] text-slate-500 font-mono mt-0.5 tabular-nums">
                {formatBytes(item.fileSize || 0)}
              </div>
            </div>

            <div className="flex items-center gap-1 shrink-0">
              {/* Preview Button */}
              {isPreviewable && item.fileUrl && (
                <button
                  type="button"
                  onClick={() => onPreviewFile(item.fileUrl!, item.fileName || 'فایل', item.fileMime)}
                  className="p-2 text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors cursor-pointer"
                  title="پیش‌نمایش آنلاین"
                >
                  <span className="material-symbols-outlined text-lg">visibility</span>
                </button>
              )}

              {/* Direct share link button */}
              {item.fileUrl && (
                <button
                  type="button"
                  onClick={() => handleCopyDirectFileLink(item.fileUrl!)}
                  className="p-2 text-slate-500 hover:text-indigo-600 rounded-lg hover:bg-slate-100 transition-colors cursor-pointer"
                  title="کپی لینک مستقیم فایل"
                >
                  <span className="material-symbols-outlined text-lg">
                    {copiedLink ? 'check' : 'share'}
                  </span>
                </button>
              )}

              {/* Direct download button */}
              {item.fileUrl && (
                <a
                  href={`${item.fileUrl}?download=1`}
                  download={item.fileName || 'download'}
                  className="p-2 text-slate-500 hover:text-indigo-600 rounded-lg hover:bg-slate-100 transition-colors cursor-pointer"
                  title="دانلود مستقیم فایل"
                >
                  <span className="material-symbols-outlined text-lg">download</span>
                </a>
              )}
            </div>
          </div>
        </div>
      )}
        </>
      )}
    </article>
  );
};
