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
    lowerName.endsWith('.webm') && mime.includes('audio');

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
        className="relative w-full max-w-4xl max-h-[92vh] flex flex-col bg-white rounded-2xl overflow-hidden shadow-2xl border border-slate-200"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Top Bar */}
        <div className="w-full flex items-center justify-between px-4 py-3 border-b border-slate-200 bg-slate-50/90 shrink-0">
          <div className="flex items-center gap-2.5 overflow-hidden">
            <span className="flex items-center justify-center w-8 h-8 rounded-lg bg-indigo-50 text-indigo-600 shrink-0">
              <span className="material-symbols-outlined text-lg">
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
            <span className="text-xs sm:text-sm font-bold text-slate-900 truncate max-w-xs sm:max-w-md ltr-text" dir="ltr">
              {fileName}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <a
              href={`${fileUrl}?download=1`}
              download={fileName}
              className="flex items-center gap-1.5 text-xs font-bold bg-indigo-600 hover:bg-indigo-700 text-white px-3.5 py-1.5 rounded-xl shadow-2xs transition active:scale-95 cursor-pointer"
              title="دانلود فایل اصلی"
            >
              <span className="material-symbols-outlined text-base">download</span>
              <span className="hidden sm:inline">دانلود مستقیم</span>
            </a>

            <button
              onClick={onClose}
              className="p-1.5 rounded-xl text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition cursor-pointer"
            >
              <span className="material-symbols-outlined text-xl">close</span>
            </button>
          </div>
        </div>

        {/* Content Viewer Area */}
        <div className="flex-1 overflow-auto p-3 sm:p-5 flex items-center justify-center min-h-[300px] max-h-[78vh] bg-[#f1f4f8]">
          {/* 1. Image Preview */}
          {isImage && (
            <img
              src={fileUrl}
              alt={fileName}
              className="max-w-full max-h-[72vh] object-contain rounded-lg shadow-sm"
            />
          )}

          {/* 2. PDF Preview */}
          {isPdf && (
            <div className="w-full h-[72vh] bg-white rounded-lg shadow-inner overflow-hidden flex flex-col">
              <iframe
                src={`${fileUrl}#toolbar=1&navpanes=0`}
                title={fileName}
                className="w-full h-full border-none"
              />
            </div>
          )}

          {/* 3. Video Preview */}
          {isVideo && (
            <div className="max-w-full max-h-[72vh] flex items-center justify-center">
              <video
                src={fileUrl}
                controls
                autoPlay
                className="max-w-full max-h-[70vh] rounded-lg shadow-md bg-black"
              />
            </div>
          )}

          {/* 4. Audio Preview */}
          {isAudio && (
            <div className="bg-white p-6 sm:p-8 rounded-2xl border border-[#e2e8f0] shadow-sm flex flex-col items-center gap-4 w-full max-w-md">
              <div className="w-16 h-16 rounded-full bg-[#00687a]/10 text-[#00687a] flex items-center justify-center">
                <span className="material-symbols-outlined text-3xl">music_note</span>
              </div>
              <div className="text-center font-bold text-sm text-[#0f172a] truncate w-full" dir="ltr">
                {fileName}
              </div>
              <audio src={fileUrl} controls autoPlay className="w-full" />
            </div>
          )}

          {/* 5. Text / Code Preview */}
          {isTextFile && (
            <div className="w-full h-[70vh] bg-white border border-[#e2e8f0] rounded-xl p-4 overflow-auto font-mono text-xs text-[#0f172a] leading-relaxed select-all">
              {isLoadingText ? (
                <div className="flex items-center justify-center h-full text-[#64748b] gap-2">
                  <span className="material-symbols-outlined animate-spin text-[#00687a]">sync</span>
                  <span>در حال خواندن محتوای فایل متنی...</span>
                </div>
              ) : textError ? (
                <div className="flex items-center justify-center h-full text-[#ba1a1a]">
                  امکان خواندن مستقیم متن وجود ندارد. لطفاً فایل را دانلود کنید.
                </div>
              ) : (
                <pre className="whitespace-pre-wrap ltr-text" dir="ltr">
                  {textContent}
                </pre>
              )}
            </div>
          )}

          {/* 6. Other / Unsupported Preview */}
          {!isImage && !isPdf && !isVideo && !isAudio && !isTextFile && (
            <div className="bg-white p-8 rounded-2xl border border-[#e2e8f0] text-center flex flex-col items-center gap-3 max-w-sm">
              <div className="w-16 h-16 rounded-full bg-[#e1e2ec] text-[#00687a] flex items-center justify-center">
                <span className="material-symbols-outlined text-3xl">draft</span>
              </div>
              <p className="text-xs text-[#64748b]">
                پیش‌نمایش آنلاین برای این پسوند فایل پشتیبانی نمی‌شود. برای مشاهده، لطفاً آن را دانلود کنید.
              </p>
              <a
                href={`${fileUrl}?download=1`}
                download={fileName}
                className="bg-[#00687a] hover:bg-[#005260] text-white px-5 py-2 rounded-xl text-xs font-bold transition flex items-center gap-1.5"
              >
                <span className="material-symbols-outlined text-base">download</span>
                <span>دانلود مستقیم فایل</span>
              </a>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
