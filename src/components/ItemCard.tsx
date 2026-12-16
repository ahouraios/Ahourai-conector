import React, { useState, useRef } from 'react';
import { SharedItem, Category } from '../types';
import { formatBytes, formatTimeAgo, isRtlText } from '../utils/helpers';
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

  const handleCopyText = (text: string) => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleCopyDirectFileLink = (fileUrl: string) => {
    if (navigator.clipboard) {
      const fullUrl = `${window.location.origin}${fileUrl}`;
      navigator.clipboard.writeText(fullUrl);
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

  const hasMarkdown = item.content && /(^#|\*\*|\*|`|\[.*\]\(.*\)|\n-\s*\[|\n[-*]\s+|\n\d+\.\s+|> )/m.test(item.content);

  return (
    <article
      onClick={() => {
        if (isSelectionMode && onToggleSelect) {
          onToggleSelect(item.id);
        }
      }}
      className={`rounded-2xl p-3.5 sm:p-4 border transition-all duration-200 group relative ${
        isSelected
          ? 'bg-indigo-50/50 dark:bg-indigo-950/40 border-indigo-500 ring-1 ring-indigo-500/30 shadow-xs'
          : 'bg-[var(--surface-card)] border-[var(--border-subtle)] shadow-2xs hover:border-indigo-300/80 dark:hover:border-indigo-700/70'
      } ${isDeleting ? 'opacity-30 pointer-events-none' : ''}`}
    >
      {/* Category accent indicator */}
      <div
        className={`absolute right-0 top-3 bottom-3 w-0.5 rounded-l-full ${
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
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-1.5 flex-wrap">
          {onToggleSelect && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onToggleSelect(item.id);
              }}
              className={`w-4.5 h-4.5 rounded-md border flex items-center justify-center transition-all cursor-pointer ${
                isSelected
                  ? 'bg-indigo-600 border-indigo-600 text-white'
                  : 'border-[var(--border-inner)] bg-[var(--surface-subtle)] hover:border-indigo-400 text-transparent opacity-80 group-hover:opacity-100'
              }`}
              title={isSelected ? 'لغو انتخاب' : 'انتخاب مورد'}
            >
              <span className="material-symbols-outlined text-[12px] font-bold">check</span>
            </button>
          )}

          {itemCategory ? (
            <span
              className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${
                itemCategory.color === 'blue'
                  ? 'bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-200 border-blue-200/80 dark:border-blue-800'
                  : itemCategory.color === 'emerald'
                  ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-200 border-emerald-200/80 dark:border-emerald-800'
                  : itemCategory.color === 'purple'
                  ? 'bg-purple-50 dark:bg-purple-950/60 text-purple-700 dark:text-purple-200 border-purple-200/80 dark:border-purple-800'
                  : itemCategory.color === 'amber'
                  ? 'bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-200 border-amber-200/80 dark:border-amber-800'
                  : itemCategory.color === 'rose'
                  ? 'bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-200 border-rose-200/80 dark:border-rose-800'
                  : 'bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-200 border-indigo-200/80 dark:border-indigo-800'
              }`}
            >
              {itemCategory.name}
            </span>
          ) : (
            <span
              className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${
                item.type === 'link'
                  ? 'bg-sky-50 dark:bg-sky-950/60 text-sky-700 dark:text-sky-200 border-sky-200/80 dark:border-sky-800'
                  : isAudio
                  ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-200 border-emerald-200/80 dark:border-emerald-800'
                  : item.type === 'file'
                  ? 'bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-200 border-indigo-200/80 dark:border-indigo-800'
                  : 'bg-teal-50 dark:bg-teal-950/60 text-teal-700 dark:text-teal-200 border-teal-200/80 dark:border-teal-800'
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

          <span className="text-[var(--text-muted)]">·</span>

          <span
            className="flex items-center gap-1 text-[10px] font-medium text-[var(--text-muted)]"
            title={item.senderDevice === 'mobile' ? 'ارسال شده از گوشی' : 'ارسال شده از کامپیوتر'}
          >
            <span className="material-symbols-outlined text-[13px] text-[var(--text-muted)]">
              {item.senderDevice === 'mobile' ? 'smartphone' : 'laptop_mac'}
            </span>
            <span>{item.senderDevice === 'mobile' ? 'گوشی' : 'سیستم'}</span>
          </span>

          <span className="text-[var(--text-muted)]">·</span>

          <span className="text-[10px] text-[var(--text-muted)] font-mono tabular-nums">
            {formatTimeAgo(item.createdAt)}
          </span>

          {item.lastEditedAt && (
            <span
              className="text-[10px] text-amber-700 dark:text-amber-200 bg-amber-50 dark:bg-amber-950/60 px-1.5 py-0.5 rounded border border-amber-200/80 dark:border-amber-800 font-semibold"
              title={`ویرایش شده در ${formatTimeAgo(item.lastEditedAt)}`}
            >
              ویرایش‌شده
            </span>
          )}

          {hasMarkdown && item.type === 'text' && (
            <span className="text-[10px] bg-[var(--surface-subtle)] text-[var(--text-secondary)] px-1.5 py-0.5 rounded border border-[var(--border-inner)] font-mono">
              Markdown
            </span>
          )}
        </div>

        {/* Action Buttons */}
        <div className="flex items-center gap-1 opacity-85 group-hover:opacity-100 transition-opacity">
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
              className="text-[var(--text-muted)] hover:text-indigo-600 dark:hover:text-indigo-300 p-1 rounded-lg border border-transparent hover:border-[var(--border-inner)] hover:bg-[var(--surface-hover)] transition-colors cursor-pointer"
              title="ویرایش این مورد"
            >
              <span className="material-symbols-outlined text-[15px]">edit</span>
            </button>
          )}

          <button
            onClick={handleDelete}
            className="text-[var(--text-muted)] hover:text-rose-600 dark:hover:text-rose-400 p-1 rounded-lg border border-transparent hover:border-rose-200 dark:hover:border-rose-800/70 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors cursor-pointer"
            title="حذف این مورد"
          >
            <span className="material-symbols-outlined text-[15px]">delete</span>
          </button>
        </div>
      </div>

      {/* Inline Editor */}
      {isEditing ? (
        <form onSubmit={handleSaveEdit} className="space-y-2.5 pt-2 text-right">
          {item.type === 'file' && (
            <div className="space-y-1">
              <label className="text-[11px] font-bold text-[var(--text-secondary)] block">نام فایل:</label>
              <input
                type="text"
                value={editFileName}
                onChange={(e) => setEditFileName(e.target.value)}
                className="w-full bg-[var(--surface-subtle)] border border-[var(--border-inner)] rounded-xl px-3 py-1.5 text-xs text-[var(--text-primary)] focus:outline-none focus:border-indigo-500 font-mono ltr-text"
                dir="ltr"
              />
            </div>
          )}

          <div className="space-y-1">
            <label className="text-[11px] font-bold text-[var(--text-secondary)] block">
              {item.type === 'file' ? 'یادداشت یا توضیحات پیوست:' : 'متن یا محتوا:'}
            </label>
            <textarea
              value={editContent}
              onChange={(e) => setEditContent(e.target.value)}
              className="w-full bg-[var(--surface-subtle)] border border-[var(--border-inner)] rounded-xl p-2.5 text-xs text-[var(--text-primary)] focus:outline-none focus:border-indigo-500 min-h-20 leading-relaxed font-sans"
              placeholder={item.type === 'file' ? 'یادداشت یا توضیحات فایل (اختیاری)...' : 'متن جدید...'}
            />
          </div>

          <div className="flex items-center justify-between flex-wrap gap-2 pt-2 border-t border-[var(--border-inner)]">
            <select
              value={editCategoryId || ''}
              onChange={(e) => setEditCategoryId(e.target.value || undefined)}
              className="bg-[var(--surface-subtle)] border border-[var(--border-inner)] rounded-xl px-2.5 py-1.5 text-[11px] text-[var(--text-primary)] font-medium focus:outline-none focus:border-indigo-500"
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
                className="px-3 py-1.5 text-[11px] font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)] bg-[var(--surface-subtle)] hover:bg-[var(--surface-hover)] border border-[var(--border-inner)] rounded-xl transition cursor-pointer"
              >
                انصراف
              </button>
              <button
                type="submit"
                disabled={isSavingEdit}
                className="flex items-center gap-1 bg-gradient-to-r from-sky-600 to-indigo-600 hover:from-sky-700 hover:to-indigo-700 text-white px-3.5 py-1.5 rounded-xl text-[11px] font-bold transition shadow-2xs active:scale-95 cursor-pointer disabled:opacity-50"
              >
                <span className="material-symbols-outlined text-[14px]">check</span>
                <span>{isSavingEdit ? 'در حال ذخیره...' : 'ذخیره تغییرات'}</span>
              </button>
            </div>
          </div>
        </form>
      ) : (
        <>
          {/* 1. TEXT */}
          {item.type === 'text' && item.content && (
            <div className="pt-0.5">
              <div
                className={`text-[var(--text-primary)] leading-relaxed select-all ${
                  textIsRtl ? 'rtl-text' : 'ltr-text font-mono text-xs'
                } ${!isExpanded && isLongText ? 'max-h-28 overflow-hidden relative' : ''}`}
              >
                <MarkdownRenderer content={item.content} />
                {!isExpanded && isLongText && (
                  <div className="absolute inset-x-0 bottom-0 h-10 bg-gradient-to-t from-[var(--surface-card)] to-transparent pointer-events-none" />
                )}
              </div>

              {isLongText && (
                <button
                  onClick={() => setIsExpanded(!isExpanded)}
                  className="text-[11px] text-indigo-600 dark:text-indigo-300 hover:text-indigo-800 dark:hover:text-indigo-200 font-bold mt-1.5 block cursor-pointer transition"
                >
                  {isExpanded ? 'بستن متن' : 'مشاهده کامل متن...'}
                </button>
              )}

              <div className="mt-2.5 flex justify-end">
                <button
                  onClick={() => handleCopyText(item.content!)}
                  className="flex items-center gap-1.5 text-[11px] text-[var(--text-secondary)] hover:text-indigo-600 dark:hover:text-indigo-300 transition-colors font-semibold cursor-pointer px-2.5 py-1 rounded-lg border border-[var(--border-inner)] bg-[var(--surface-subtle)] hover:bg-[var(--surface-hover)]"
                >
                  <span className="material-symbols-outlined text-[14px]">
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
              <div className="flex items-start gap-2.5 bg-sky-50/70 dark:bg-sky-950/40 p-3 rounded-xl border border-sky-200/80 dark:border-sky-800/70">
                <span className="material-symbols-outlined text-sky-600 dark:text-sky-400 text-xl mt-0.5 shrink-0">
                  link
                </span>
                <div className="overflow-hidden flex-1 min-w-0">
                  <h4 className="text-[11px] font-bold text-sky-950 dark:text-sky-100 truncate">
                    پیوند وب اشتراک‌گذاری شده
                  </h4>
                  <a
                    href={item.content}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[11px] text-sky-700 dark:text-sky-300 truncate block hover:underline ltr-text font-mono mt-1"
                    dir="ltr"
                  >
                    {item.content}
                  </a>
                </div>
              </div>

              <div className="mt-2.5 flex justify-end gap-2">
                <button
                  onClick={() => handleCopyText(item.content!)}
                  className="flex items-center gap-1 text-[11px] text-[var(--text-secondary)] hover:text-sky-700 dark:hover:text-sky-300 transition-colors font-semibold cursor-pointer px-2.5 py-1 rounded-lg border border-[var(--border-inner)] bg-[var(--surface-subtle)] hover:bg-[var(--surface-hover)]"
                >
                  <span className="material-symbols-outlined text-[14px]">
                    {copied ? 'check' : 'content_copy'}
                  </span>
                  <span>{copied ? 'کپی شد!' : 'کپی پیوند'}</span>
                </button>

                <a
                  href={item.content}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-1 text-[11px] text-sky-700 dark:text-sky-200 hover:text-sky-900 dark:hover:text-white font-bold px-2.5 py-1 rounded-lg border border-sky-200/80 dark:border-sky-800 bg-sky-50/70 dark:bg-sky-950/50 transition"
                >
                  <span>باز کردن پیوند</span>
                  <span className="material-symbols-outlined text-[14px]">open_in_new</span>
                </a>
              </div>
            </div>
          )}

          {/* 3. FILE / IMAGE / AUDIO */}
          {item.type === 'file' && (
            <div className="flex flex-col gap-2">
              {/* Optional Caption */}
              {item.content && item.content.trim() && (
                <div className="bg-[var(--surface-subtle)] border border-[var(--border-inner)] rounded-xl p-2.5">
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-[10px] font-bold text-[var(--text-secondary)] flex items-center gap-1">
                      <span className="material-symbols-outlined text-[13px] text-indigo-500 dark:text-indigo-400">notes</span>
                      <span>توضیحات همراه فایل:</span>
                    </span>
                    <button
                      onClick={() => handleCopyText(item.content!)}
                      className="flex items-center gap-1 text-[10px] text-[var(--text-muted)] hover:text-indigo-600 dark:hover:text-indigo-300 transition-colors cursor-pointer"
                      title="کپی متن توضیحات"
                    >
                      <span className="material-symbols-outlined text-[12px]">
                        {copied ? 'check' : 'content_copy'}
                      </span>
                      <span>{copied ? 'کپی شد' : 'کپی متن'}</span>
                    </button>
                  </div>
                  <div
                    className={`text-[var(--text-primary)] leading-relaxed select-all ${
                      textIsRtl ? 'rtl-text' : 'ltr-text font-mono'
                    } ${!isExpanded && isLongText ? 'max-h-24 overflow-hidden' : ''}`}
                  >
                    <MarkdownRenderer content={item.content} />
                  </div>
                  {isLongText && (
                    <button
                      onClick={() => setIsExpanded(!isExpanded)}
                      className="text-[10px] text-indigo-600 dark:text-indigo-300 hover:underline font-bold mt-1 block cursor-pointer"
                    >
                      {isExpanded ? 'بستن متن' : 'مشاهده کامل توضیحات...'}
                    </button>
                  )}
                </div>
              )}

              {/* Audio Player */}
              {isAudio && item.fileUrl && (
                <div className="bg-emerald-50/90 dark:bg-emerald-950/50 rounded-2xl p-2.5 border border-emerald-200 dark:border-emerald-800/80 flex flex-col sm:flex-row items-center justify-between gap-2.5">
                  <div className="flex items-center gap-2.5 w-full sm:w-auto">
                    <div className="w-8 h-8 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0">
                      <span className="material-symbols-outlined text-[16px]">mic</span>
                    </div>
                    <div className="overflow-hidden">
                      <div className="text-[11px] font-bold text-emerald-950 dark:text-emerald-100 truncate max-w-[150px] sm:max-w-[200px]">
                        {item.fileName?.startsWith('voice_') ? 'پیام صوتی ضبط شده' : item.fileName}
                      </div>
                      <div className="text-[10px] text-emerald-700 dark:text-emerald-300 font-mono">
                        {formatBytes(item.fileSize || 0)}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 w-full sm:w-auto justify-between sm:justify-end">
                    <audio ref={audioRef} src={item.fileUrl} controls className="h-8 max-w-[240px] flex-1 sm:flex-none" />
                    <button
                      type="button"
                      onClick={handlePlaybackRateChange}
                      className="px-2 py-1 rounded-lg bg-emerald-100 dark:bg-emerald-900/70 hover:bg-emerald-200 text-emerald-800 dark:text-emerald-100 border border-emerald-200/80 dark:border-emerald-700 text-[10px] font-bold font-mono transition cursor-pointer shrink-0"
                      title="تغییر سرعت پخش"
                    >
                      {playbackRate}x
                    </button>
                  </div>
                </div>
              )}

              {/* File Download / Preview Card */}
              <div className="flex items-center gap-2.5 bg-[var(--surface-subtle)] p-2.5 rounded-xl border border-[var(--border-inner)]">
                {isImage && item.fileUrl ? (
                  <img
                    src={item.fileUrl}
                    alt={item.fileName || 'تصویر'}
                    onClick={() => onPreviewFile(item.fileUrl!, item.fileName || 'تصویر', item.fileMime)}
                    className="w-11 h-11 object-cover rounded-lg border border-[var(--border-inner)] cursor-pointer hover:opacity-90 hover:scale-105 transition-all shrink-0"
                  />
                ) : (
                  <div
                    onClick={() => isPreviewable && item.fileUrl && onPreviewFile(item.fileUrl, item.fileName || 'فایل', item.fileMime)}
                    className={`w-11 h-11 rounded-lg border flex items-center justify-center shrink-0 transition-all ${
                      isPdf
                        ? 'bg-rose-100 dark:bg-rose-950/70 text-rose-600 dark:text-rose-300 border-rose-200 dark:border-rose-800'
                        : isVideo
                        ? 'bg-purple-100 dark:bg-purple-950/70 text-purple-600 dark:text-purple-300 border-purple-200 dark:border-purple-800'
                        : isAudio
                        ? 'bg-emerald-100 dark:bg-emerald-950/70 text-emerald-600 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800'
                        : isZip
                        ? 'bg-amber-100 dark:bg-amber-950/70 text-amber-600 dark:text-amber-300 border-amber-200 dark:border-amber-800'
                        : 'bg-indigo-100 dark:bg-indigo-950/70 text-indigo-600 dark:text-indigo-300 border-indigo-200 dark:border-indigo-800'
                    } ${isPreviewable ? 'cursor-pointer hover:scale-105' : ''}`}
                    title={isPreviewable ? 'کلیک برای پیش‌نمایش' : undefined}
                  >
                    <span className="material-symbols-outlined text-xl">
                      {isPdf ? 'picture_as_pdf' : isVideo ? 'movie' : isAudio ? 'mic' : isZip ? 'folder_zip' : 'draft'}
                    </span>
                  </div>
                )}

                <div className="flex-1 overflow-hidden min-w-0">
                  <div
                    className="text-xs font-semibold text-[var(--text-primary)] truncate ltr-text"
                    dir="ltr"
                    title={item.fileName}
                  >
                    {item.fileName}
                  </div>
                  <div className="text-[10px] text-[var(--text-muted)] font-mono mt-0.5 tabular-nums">
                    {formatBytes(item.fileSize || 0)}
                  </div>
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  {isPreviewable && item.fileUrl && (
                    <button
                      type="button"
                      onClick={() => onPreviewFile(item.fileUrl!, item.fileName || 'فایل', item.fileMime)}
                      className="p-1.5 text-indigo-600 dark:text-indigo-300 hover:bg-indigo-50 dark:hover:bg-indigo-950/60 border border-transparent hover:border-indigo-200 dark:hover:border-indigo-800 rounded-lg transition-colors cursor-pointer"
                      title="پیش‌نمایش آنلاین"
                    >
                      <span className="material-symbols-outlined text-[17px]">visibility</span>
                    </button>
                  )}

                  {item.fileUrl && (
                    <button
                      type="button"
                      onClick={() => handleCopyDirectFileLink(item.fileUrl!)}
                      className="p-1.5 text-[var(--text-secondary)] hover:text-indigo-600 dark:hover:text-indigo-300 rounded-lg border border-transparent hover:border-[var(--border-inner)] hover:bg-[var(--surface-hover)] transition-colors cursor-pointer"
                      title="کپی لینک مستقیم فایل"
                    >
                      <span className="material-symbols-outlined text-[17px]">
                        {copiedLink ? 'check' : 'share'}
                      </span>
                    </button>
                  )}

                  {item.fileUrl && (
                    <a
                      href={item.fileUrl}
                      download={item.fileName || 'download'}
                      className="p-1.5 text-[var(--text-secondary)] hover:text-indigo-600 dark:hover:text-indigo-300 rounded-lg border border-transparent hover:border-[var(--border-inner)] hover:bg-[var(--surface-hover)] transition-colors cursor-pointer"
                      title="دانلود مستقیم فایل"
                    >
                      <span className="material-symbols-outlined text-[17px]">download</span>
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
