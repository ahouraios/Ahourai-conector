import React, { useState, useEffect } from 'react';

interface FilePreviewModalProps {
  isOpen: boolean;
  onClose: () => void;
  fileUrl: string;
  fileName: string;
  fileMime?: string;
}

export const FilePreviewModal: React.FC<FilePreviewModalProps> = ({
  isOpen,
  onClose,
  fileUrl,
  fileName,
  fileMime,
}) => {
  const [textContent, setTextContent] = useState<string | null>(null);
  const [isLoadingText, setIsLoadingText] = useState(false);
  const [textError, setTextError] = useState(false);

  const lowerName = (fileName || '').toLowerCase();
  const mime = (fileMime || '').toLowerCase();

  const isImage =
    mime.startsWith('image/') ||
    lowerName.endsWith('.png') ||
    lowerName.endsWith('.jpg') ||
    lowerName.endsWith('.jpeg') ||
    lowerName.endsWith('.svg') ||
    lowerName.endsWith('.webp') ||
    lowerName.endsWith('.gif');

  const isPdf = mime.includes('pdf') || lowerName.endsWith('.pdf');

  const isVideo =
    mime.startsWith('video/') ||
    lowerName.endsWith('.mp4') ||
    lowerName.endsWith('.webm') ||
    lowerName.endsWith('.mov') ||
    lowerName.endsWith('.mkv');

  const isAudio =
    mime.startsWith('audio/') ||
    lowerName.endsWith('.mp3') ||
    lowerName.endsWith('.wav') ||
    lowerName.endsWith('.ogg') ||
    lowerName.endsWith('.m4a') ||
    (lowerName.endsWith('.webm') && mime.includes('audio'));

  const isTextFile =
    mime.startsWith('text/') ||
    lowerName.endsWith('.txt') ||
    lowerName.endsWith('.json') ||
    lowerName.endsWith('.md') ||
    lowerName.endsWith('.js') ||
    lowerName.endsWith('.ts') ||
    lowerName.endsWith('.tsx') ||
    lowerName.endsWith('.jsx') ||
    lowerName.endsWith('.css') ||
    lowerName.endsWith('.html') ||
    lowerName.endsWith('.log') ||
    lowerName.endsWith('.csv');

  useEffect(() => {
    if (isOpen && isTextFile && fileUrl) {
      setIsLoadingText(true);
      setTextError(false);
      fetch(fileUrl)
        .then((res) => {
          if (!res.ok) throw new Error('Failed to load');
          return res.text();
        })
        .then((txt) => {
          setTextContent(txt);
          setIsLoadingText(false);
        })
        .catch(() => {
          setTextError(true);
          setIsLoadingText(false);
        });
    } else {
      setTextContent(null);
    }
  }, [isOpen, isTextFile, fileUrl]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-slate-950/80 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-4xl max-h-[92vh] flex flex-col bg-[var(--surface-card)] text-[var(--text-primary)] rounded-2xl overflow-hidden shadow-2xl border border-[var(--border-subtle)]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Top Bar */}
        <div className="w-full flex items-center justify-between px-4 py-2.5 border-b border-[var(--border-inner)] bg-[var(--surface-subtle)] shrink-0">
          <div className="flex items-center gap-2.5 overflow-hidden">
            <span className="flex items-center justify-center w-8 h-8 rounded-lg bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-300 border border-indigo-200/70 dark:border-indigo-800/70 shrink-0">
              <span className="material-symbols-outlined text-[16px]">
                {isImage
                  ? 'image'
                  : isPdf
                  ? 'picture_as_pdf'
                  : isVideo
                  ? 'movie'
                  : isAudio
                  ? 'audiotrack'
                  : isTextFile
                  ? 'article'
                  : 'draft'}
              </span>
            </span>
            <span className="text-xs font-bold text-[var(--text-primary)] truncate max-w-xs sm:max-w-md ltr-text" dir="ltr">
              {fileName}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <a
              href={fileUrl}
              download={fileName}
              className="flex items-center gap-1.5 text-[11px] font-bold bg-indigo-600 hover:bg-indigo-700 text-white px-3 py-1.5 rounded-xl transition active:scale-95 cursor-pointer"
              title="دانلود فایل اصلی"
            >
              <span className="material-symbols-outlined text-[15px]">download</span>
              <span className="hidden sm:inline">دانلود مستقیم</span>
            </a>

            <button
              onClick={onClose}
              className="p-1.5 rounded-xl border border-[var(--border-inner)] bg-[var(--surface-card)] text-[var(--text-muted)] hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/50 transition cursor-pointer"
            >
              <span className="material-symbols-outlined text-[18px]">close</span>
            </button>
          </div>
        </div>

        {/* Content Viewer Area */}
        <div className="flex-1 overflow-auto p-3 sm:p-5 flex items-center justify-center min-h-[300px] max-h-[78vh] bg-[var(--canvas-bg)]">
          {isImage && (
            <img
              src={fileUrl}
              alt={fileName}
              className="max-w-full max-h-[72vh] object-contain rounded-lg border border-[var(--border-inner)] shadow-sm"
            />
          )}

          {isPdf && (
            <div className="w-full h-[72vh] bg-white rounded-lg border border-[var(--border-inner)] overflow-hidden flex flex-col">
              <iframe
                src={`${fileUrl}#toolbar=1&navpanes=0`}
                title={fileName}
                className="w-full h-full border-none"
              />
            </div>
          )}

          {isVideo && (
            <div className="max-w-full max-h-[72vh] flex items-center justify-center">
              <video
                src={fileUrl}
                controls
                autoPlay
                className="max-w-full max-h-[70vh] rounded-lg border border-[var(--border-inner)] shadow-md bg-black"
              />
            </div>
          )}

          {isAudio && (
            <div className="bg-[var(--surface-card)] p-6 sm:p-7 rounded-2xl border border-[var(--border-subtle)] flex flex-col items-center gap-4 w-full max-w-md">
              <div className="w-14 h-14 rounded-full bg-sky-50 dark:bg-sky-950/60 border border-sky-200 dark:border-sky-800 text-sky-600 dark:text-sky-300 flex items-center justify-center">
                <span className="material-symbols-outlined text-2xl">music_note</span>
              </div>
              <div className="text-center font-bold text-xs sm:text-sm text-[var(--text-primary)] truncate w-full" dir="ltr">
                {fileName}
              </div>
              <audio src={fileUrl} controls autoPlay className="w-full" />
            </div>
          )}

          {isTextFile && (
            <div className="w-full h-[70vh] bg-[var(--surface-card)] border border-[var(--border-inner)] rounded-xl p-4 overflow-auto font-mono text-xs text-[var(--text-primary)] leading-relaxed select-all">
              {isLoadingText ? (
                <div className="flex items-center justify-center h-full text-[var(--text-muted)] gap-2">
                  <span className="material-symbols-outlined animate-spin text-indigo-500">sync</span>
                  <span>در حال خواندن محتوای فایل متنی...</span>
                </div>
              ) : textError ? (
                <div className="flex items-center justify-center h-full text-rose-600 dark:text-rose-400">
                  امکان خواندن مستقیم متن وجود ندارد. لطفاً فایل را دانلود کنید.
                </div>
              ) : (
                <pre className="whitespace-pre-wrap ltr-text" dir="ltr">
                  {textContent}
                </pre>
              )}
            </div>
          )}

          {!isImage && !isPdf && !isVideo && !isAudio && !isTextFile && (
            <div className="bg-[var(--surface-card)] p-7 rounded-2xl border border-[var(--border-subtle)] text-center flex flex-col items-center gap-3 max-w-sm">
              <div className="w-14 h-14 rounded-full bg-[var(--surface-subtle)] border border-[var(--border-inner)] text-indigo-600 dark:text-indigo-300 flex items-center justify-center">
                <span className="material-symbols-outlined text-2xl">draft</span>
              </div>
              <p className="text-[11px] text-[var(--text-muted)] leading-relaxed">
                پیش‌نمایش آنلاین برای این پسوند فایل پشتیبانی نمی‌شود. برای مشاهده، لطفاً آن را دانلود کنید.
              </p>
              <a
                href={fileUrl}
                download={fileName}
                className="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-xl text-[11px] font-bold transition flex items-center gap-1.5"
              >
                <span className="material-symbols-outlined text-[15px]">download</span>
                <span>دانلود مستقیم فایل</span>
              </a>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
