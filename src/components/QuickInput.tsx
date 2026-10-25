import React, { useState, useRef, useEffect } from 'react';
import { Category } from '../types';
import { isValidUrl, isMobileDevice, toPersianDigits, formatBytes } from '../utils/helpers';
import { MarkdownRenderer } from '../utils/markdown';

interface QuickInputProps {
  categories: Category[];
  selectedCategoryId: string | null;
  onSendText: (content: string, type: 'text' | 'link', categoryId?: string) => Promise<void>;
  onSendFiles: (files: File[], categoryId?: string, note?: string) => Promise<void>;
  isUploading: boolean;
  uploadProgress: number;
  showToast?: (message: string, type?: 'success' | 'error') => void;
}

export const QuickInput: React.FC<QuickInputProps> = ({
  categories,
  selectedCategoryId,
  onSendText,
  onSendFiles,
  isUploading,
  uploadProgress,
  showToast,
}) => {
  const [content, setContent] = useState('');
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [activeCategoryId, setActiveCategoryId] = useState<string | undefined>(
    selectedCategoryId || undefined
  );
  const [isDragging, setIsDragging] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isPreviewMode, setIsPreviewMode] = useState(false);
  const [isFormatMenuOpen, setIsFormatMenuOpen] = useState(false);

  // Voice Recording States
  const [isRecording, setIsRecording] = useState(false);
  const [isRecordingPaused, setIsRecordingPaused] = useState(false);
  const [recordingDuration, setRecordingDuration] = useState(0);
  const [recordedAudioBlob, setRecordedAudioBlob] = useState<Blob | null>(null);
  const [recordedAudioUrl, setRecordedAudioUrl] = useState<string | null>(null);
  const [recordedAudioFile, setRecordedAudioFile] = useState<File | null>(null);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const recordingTimerRef = useRef<NodeJS.Timeout | null>(null);
  const audioStreamRef = useRef<MediaStream | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const formatMenuRef = useRef<HTMLDivElement>(null);

  // Click outside to close format dropdown
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (formatMenuRef.current && !formatMenuRef.current.contains(e.target as Node)) {
        setIsFormatMenuOpen(false);
      }
    };
    if (isFormatMenuOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isFormatMenuOpen]);

  useEffect(() => {
    return () => {
      if (recordingTimerRef.current) clearInterval(recordingTimerRef.current);
      if (audioStreamRef.current) {
        audioStreamRef.current.getTracks().forEach((track) => track.stop());
      }
      if (recordedAudioUrl) {
        URL.revokeObjectURL(recordedAudioUrl);
      }
    };
  }, [recordedAudioUrl]);

  useEffect(() => {
    if (selectedCategoryId) {
      setActiveCategoryId(selectedCategoryId);
    }
  }, [selectedCategoryId]);

  // Clean Markdown formatter: Never inserts dummy text placeholders!
  const applyMarkdownFormat = (
    type: 'bold' | 'italic' | 'h1' | 'h2' | 'checklist' | 'numbered' | 'bullet' | 'code' | 'quote' | 'link'
  ) => {
    if (!textareaRef.current) return;
    const textarea = textareaRef.current;
    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const selected = content.substring(start, end);

    let replacement = '';
    let cursorOffset = 0;

    switch (type) {
      case 'bold':
        if (selected) {
          replacement = `**${selected}**`;
          cursorOffset = replacement.length;
        } else {
          replacement = `****`;
          cursorOffset = 2; // place cursor inside **|**
        }
        break;
      case 'italic':
        if (selected) {
          replacement = `*${selected}*`;
          cursorOffset = replacement.length;
        } else {
          replacement = `**`;
          cursorOffset = 1; // place cursor inside *|*
        }
        break;
      case 'h1':
        replacement = selected ? `# ${selected}` : `# `;
        cursorOffset = replacement.length;
        break;
      case 'h2':
        replacement = selected ? `## ${selected}` : `## `;
        cursorOffset = replacement.length;
        break;
      case 'checklist':
        replacement = selected ? `- [ ] ${selected}` : `- [ ] `;
        cursorOffset = replacement.length;
        break;
      case 'numbered':
        replacement = selected ? `1. ${selected}` : `1. `;
        cursorOffset = replacement.length;
        break;
      case 'bullet':
        replacement = selected ? `- ${selected}` : `- `;
        cursorOffset = replacement.length;
        break;
      case 'code':
        if (selected) {
          replacement = `\`\`\`\n${selected}\n\`\`\``;
          cursorOffset = replacement.length;
        } else {
          replacement = `\`\`\`\n\n\`\`\``;
          cursorOffset = 4; // cursor inside the code block
        }
        break;
      case 'quote':
        replacement = selected ? `> ${selected}` : `> `;
        cursorOffset = replacement.length;
        break;
      case 'link':
        if (selected) {
          replacement = `[${selected}](https://)`;
          cursorOffset = replacement.length - 1;
        } else {
          replacement = `[](https://)`;
          cursorOffset = 1; // cursor inside the brackets
        }
        break;
    }

    const newContent = content.substring(0, start) + replacement + content.substring(end);
    setContent(newContent);
    setIsFormatMenuOpen(false);

    setTimeout(() => {
      textarea.focus();
      const newPos = start + cursorOffset;
      textarea.setSelectionRange(newPos, newPos);
    }, 40);
  };

  const startVoiceRecording = async () => {
    try {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        showToast?.('مرورگر شما از قابلیت ضبط صدا پشتیبانی نمی‌کند یا دسترسی میکروفون غیرفعال است.', 'error');
        return;
      }

      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      audioStreamRef.current = stream;

      const mimeType = MediaRecorder.isTypeSupported('audio/webm;codecs=opus')
        ? 'audio/webm;codecs=opus'
        : MediaRecorder.isTypeSupported('audio/mp4')
        ? 'audio/mp4'
        : '';

      const recorder = mimeType
        ? new MediaRecorder(stream, { mimeType })
        : new MediaRecorder(stream);

      mediaRecorderRef.current = recorder;
      audioChunksRef.current = [];

      recorder.ondataavailable = (event) => {
        if (event.data && event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      recorder.onstop = () => {
        const type = recorder.mimeType || 'audio/webm';
        const blob = new Blob(audioChunksRef.current, { type });
        const ext = type.includes('mp4') ? 'm4a' : 'webm';
        const now = new Date();
        const dateStr = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}${String(now.getDate()).padStart(2, '0')}_${String(now.getHours()).padStart(2, '0')}${String(now.getMinutes()).padStart(2, '0')}${String(now.getSeconds()).padStart(2, '0')}`;
        const fileName = `voice_${dateStr}.${ext}`;
        const file = new File([blob], fileName, { type });

        setRecordedAudioBlob(blob);
        setRecordedAudioFile(file);
        const url = URL.createObjectURL(blob);
        setRecordedAudioUrl(url);

        if (audioStreamRef.current) {
          audioStreamRef.current.getTracks().forEach((track) => track.stop());
          audioStreamRef.current = null;
        }
      };

      recorder.start(200);
      setIsRecording(true);
      setIsRecordingPaused(false);
      setRecordingDuration(0);
      setRecordedAudioBlob(null);
      setRecordedAudioUrl(null);
      setRecordedAudioFile(null);

      if (recordingTimerRef.current) clearInterval(recordingTimerRef.current);
      recordingTimerRef.current = setInterval(() => {
        setRecordingDuration((prev) => prev + 1);
      }, 1000);
    } catch (err: any) {
      console.error('Microphone error:', err);
      showToast?.('دسترسی به میکروفون امکان‌پذیر نشد. لطفاً مجوز میکروفون را در مرورگر تأیید فرمایید.', 'error');
    }
  };

  const pauseVoiceRecording = () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state === 'recording') {
      mediaRecorderRef.current.pause();
      setIsRecordingPaused(true);
      if (recordingTimerRef.current) clearInterval(recordingTimerRef.current);
    }
  };

  const resumeVoiceRecording = () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state === 'paused') {
      mediaRecorderRef.current.resume();
      setIsRecordingPaused(false);
      recordingTimerRef.current = setInterval(() => {
        setRecordingDuration((prev) => prev + 1);
      }, 1000);
    }
  };

  const stopVoiceRecording = () => {
    if (recordingTimerRef.current) clearInterval(recordingTimerRef.current);
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
    }
    setIsRecording(false);
    setIsRecordingPaused(false);
  };

  const cancelVoiceRecording = () => {
    if (recordingTimerRef.current) clearInterval(recordingTimerRef.current);
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
    }
    if (audioStreamRef.current) {
      audioStreamRef.current.getTracks().forEach((track) => track.stop());
      audioStreamRef.current = null;
    }
    setIsRecording(false);
    setIsRecordingPaused(false);
    setRecordingDuration(0);
    setRecordedAudioBlob(null);
    setRecordedAudioFile(null);
    if (recordedAudioUrl) {
      URL.revokeObjectURL(recordedAudioUrl);
      setRecordedAudioUrl(null);
    }
  };

  const handleAttachRecordedAudio = () => {
    if (recordedAudioFile) {
      handleAddFiles([recordedAudioFile]);
      cancelVoiceRecording();
    }
  };

  const formatTimer = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins < 10 ? '0' : ''}${mins}:${secs < 10 ? '0' : ''}${secs}`;
  };

  const isUrl = !selectedFiles.length && isValidUrl(content.trim());

  const handleAddFiles = (newFiles: FileList | File[]) => {
    const filesArray = Array.from(newFiles);
    if (!filesArray.length) return;
    setSelectedFiles((prev) => [...prev, ...filesArray]);
  };

  const handleRemoveFile = (indexToRemove: number) => {
    setSelectedFiles((prev) => prev.filter((_, i) => i !== indexToRemove));
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleSubmit = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const trimmed = content.trim();

    if (selectedFiles.length > 0) {
      if (isSubmitting || isUploading) return;
      setIsSubmitting(true);
      try {
        await onSendFiles(selectedFiles, activeCategoryId, trimmed || undefined);
        setSelectedFiles([]);
        setContent('');
        setIsPreviewMode(false);
        if (fileInputRef.current) fileInputRef.current.value = '';
      } finally {
        setIsSubmitting(false);
      }
      return;
    }

    if (!trimmed || isSubmitting || isUploading) return;
    setIsSubmitting(true);
    try {
      await onSendText(trimmed, isUrl ? 'link' : 'text', activeCategoryId);
      setContent('');
      setIsPreviewMode(false);
      if (textareaRef.current) {
        textareaRef.current.style.height = '6rem';
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter') {
      // Enter key strictly adds a new line. Never submit on Enter!
      e.stopPropagation();
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      handleAddFiles(e.target.files);
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      handleAddFiles(e.dataTransfer.files);
    }
  };

  const handlePaste = (e: React.ClipboardEvent) => {
    const items = e.clipboardData.items;
    const pastedFiles: File[] = [];
    for (let i = 0; i < items.length; i++) {
      if (items[i].kind === 'file') {
        const file = items[i].getAsFile();
        if (file) pastedFiles.push(file);
      }
    }
    if (pastedFiles.length > 0) {
      e.preventDefault();
      handleAddFiles(pastedFiles);
    }
  };

  const totalFilesSize = selectedFiles.reduce((acc, f) => acc + f.size, 0);

  return (
    <div
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      className={`bg-white rounded-2xl p-4 sm:p-5 border transition-all duration-200 relative shadow-sm hover:shadow-md ${
        isDragging
          ? 'border-indigo-500 ring-4 ring-indigo-500/10 bg-indigo-50/40'
          : 'border-slate-200/90'
      }`}
    >
      {/* Upload progress overlay */}
      {isUploading && (
        <div className="absolute inset-0 bg-white/95 backdrop-blur-xs rounded-2xl z-20 flex flex-col items-center justify-center p-6 gap-3">
          <div className="flex items-center gap-2 text-indigo-600 font-bold text-sm">
            <span className="material-symbols-outlined animate-spin text-xl">sync</span>
            <span>در حال ارسال به فضای ابری هاست... ({toPersianDigits(uploadProgress)}%)</span>
          </div>
          <div className="w-full max-w-xs bg-slate-100 rounded-full h-2.5 overflow-hidden border border-slate-200">
            <div
              className="bg-gradient-to-r from-sky-500 to-indigo-600 h-full transition-all duration-200 rounded-full"
              style={{ width: `${uploadProgress}%` }}
            />
          </div>
        </div>
      )}

      {/* Quick Input Header */}
      <div className="flex items-center justify-between mb-3 flex-wrap gap-2">
        <div className="flex items-center gap-2">
          <span className="flex items-center justify-center w-7 h-7 rounded-lg bg-indigo-50 text-indigo-600">
            <span className="material-symbols-outlined text-lg">edit_note</span>
          </span>
          <h2 className="text-sm sm:text-base font-bold text-slate-900">
            ورودی و اشتراک‌گذاری سریع
          </h2>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {/* Preview Toggle Button */}
          {content.trim() && (
            <button
              type="button"
              onClick={() => setIsPreviewMode(!isPreviewMode)}
              className={`flex items-center gap-1 text-[11px] font-bold px-2.5 py-1 rounded-xl border transition cursor-pointer ${
                isPreviewMode
                  ? 'bg-indigo-600 text-white border-indigo-600'
                  : 'bg-slate-100 text-slate-700 border-slate-200 hover:bg-slate-200'
              }`}
              title="پیش‌نمایش زنده قالب‌بندی متنی Markdown"
            >
              <span className="material-symbols-outlined text-xs">
                {isPreviewMode ? 'edit' : 'visibility'}
              </span>
              <span>{isPreviewMode ? 'ویرایش متن' : 'پیش‌نمایش زنده'}</span>
            </button>
          )}

          {selectedFiles.length > 0 ? (
            <span className="inline-flex items-center gap-1 text-[11px] font-bold text-indigo-700 bg-indigo-50 px-2.5 py-0.5 rounded-full border border-indigo-200/60">
              <span className="material-symbols-outlined text-xs">attach_file</span>
              <span>{toPersianDigits(selectedFiles.length)} فایل پیوست شد</span>
            </span>
          ) : content.trim() ? (
            <span
              className={`inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-0.5 rounded-full border ${
                isUrl
                  ? 'text-sky-700 bg-sky-50 border-sky-200/60'
                  : 'text-emerald-700 bg-emerald-50 border-emerald-200/60'
              }`}
            >
              <span className="material-symbols-outlined text-xs">
                {isUrl ? 'link' : 'text_fields'}
              </span>
              <span>{isUrl ? 'تشخیص: پیوند' : 'یادداشت متنی'}</span>
            </span>
          ) : null}

          {/* Category Dropdown */}
          <select
            value={activeCategoryId || ''}
            onChange={(e) => setActiveCategoryId(e.target.value || undefined)}
            className="bg-slate-50 border border-slate-200 rounded-xl px-2.5 py-1.5 text-xs text-slate-700 font-medium focus:outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/10 cursor-pointer transition shadow-2xs"
          >
            <option value="">دسته‌بندی (پیش‌فرض)</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Markdown Formatting Inline Dropdown (Clean, elegant, non-popup on mobile) */}
      {!isPreviewMode && (
        <div className="flex items-center justify-between pb-2 mb-1.5 border-b border-slate-100 text-slate-600">
          <div className="relative" ref={formatMenuRef}>
            <button
              type="button"
              onClick={() => setIsFormatMenuOpen(!isFormatMenuOpen)}
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-slate-700 bg-slate-100/90 hover:bg-slate-200/90 rounded-xl border border-slate-200 transition-all cursor-pointer shadow-2xs active:scale-95"
              title="قالب‌بندی متن (Markdown)"
            >
              <span className="material-symbols-outlined text-sm text-indigo-600">format_paint</span>
              <span>قالب‌بندی متن</span>
              <span className="material-symbols-outlined text-xs text-slate-400">
                {isFormatMenuOpen ? 'expand_less' : 'expand_more'}
              </span>
            </button>

            {/* Inline Dropdown (Anchored directly under button, never full-screen popup) */}
            {isFormatMenuOpen && (
              <div className="absolute top-full right-0 mt-1.5 w-60 bg-white border border-slate-200 rounded-2xl shadow-xl p-1.5 z-30 grid grid-cols-2 gap-1 animate-in fade-in zoom-in-95">
                <button
                  type="button"
                  onClick={() => applyMarkdownFormat('bold')}
                  className="flex items-center gap-2 px-2.5 py-1.5 rounded-xl hover:bg-slate-50 text-slate-700 text-xs font-bold transition cursor-pointer text-right"
                  title="متن بولد"
                >
                  <span className="w-5 text-center font-extrabold text-indigo-600">B</span>
                  <span>بولد (پررنگ)</span>
                </button>
                <button
                  type="button"
                  onClick={() => applyMarkdownFormat('italic')}
                  className="flex items-center gap-2 px-2.5 py-1.5 rounded-xl hover:bg-slate-50 text-slate-700 text-xs italic transition cursor-pointer text-right"
                  title="متن مورب"
                >
                  <span className="w-5 text-center font-serif italic text-indigo-600">I</span>
                  <span>مورب</span>
                </button>
                <button
                  type="button"
                  onClick={() => applyMarkdownFormat('h1')}
                  className="flex items-center gap-2 px-2.5 py-1.5 rounded-xl hover:bg-slate-50 text-slate-700 text-xs font-bold transition cursor-pointer text-right"
                  title="تیتر بزرگ"
                >
                  <span className="w-5 text-center text-[11px] font-mono font-black text-indigo-600">H1</span>
                  <span>تیتر اصلی</span>
                </button>
                <button
                  type="button"
                  onClick={() => applyMarkdownFormat('h2')}
                  className="flex items-center gap-2 px-2.5 py-1.5 rounded-xl hover:bg-slate-50 text-slate-700 text-xs font-bold transition cursor-pointer text-right"
                  title="زیرتیتر"
                >
                  <span className="w-5 text-center text-[11px] font-mono font-black text-indigo-600">H2</span>
                  <span>زیرتیتر</span>
                </button>
                <button
                  type="button"
                  onClick={() => applyMarkdownFormat('checklist')}
                  className="flex items-center gap-2 px-2.5 py-1.5 rounded-xl hover:bg-slate-50 text-slate-700 text-xs font-medium transition cursor-pointer text-right"
                  title="چک‌لیست کاری"
                >
                  <span className="material-symbols-outlined text-sm text-emerald-600 w-5 text-center">check_box</span>
                  <span>چک‌لیست</span>
                </button>
                <button
                  type="button"
                  onClick={() => applyMarkdownFormat('numbered')}
                  className="flex items-center gap-2 px-2.5 py-1.5 rounded-xl hover:bg-slate-50 text-slate-700 text-xs font-medium transition cursor-pointer text-right"
                  title="لیست شماره‌دار"
                >
                  <span className="material-symbols-outlined text-sm text-indigo-600 w-5 text-center">format_list_numbered</span>
                  <span>شماره‌دار</span>
                </button>
                <button
                  type="button"
                  onClick={() => applyMarkdownFormat('bullet')}
                  className="flex items-center gap-2 px-2.5 py-1.5 rounded-xl hover:bg-slate-50 text-slate-700 text-xs font-medium transition cursor-pointer text-right"
                  title="لیست بالت‌دار"
                >
                  <span className="material-symbols-outlined text-sm text-indigo-600 w-5 text-center">format_list_bulleted</span>
                  <span>لیست بالت</span>
                </button>
                <button
                  type="button"
                  onClick={() => applyMarkdownFormat('code')}
                  className="flex items-center gap-2 px-2.5 py-1.5 rounded-xl hover:bg-slate-50 text-slate-700 text-xs font-medium transition cursor-pointer text-right"
                  title="بلوک کد"
                >
                  <span className="material-symbols-outlined text-sm text-slate-700 w-5 text-center">code</span>
                  <span>کد نویسی</span>
                </button>
                <button
                  type="button"
                  onClick={() => applyMarkdownFormat('quote')}
                  className="flex items-center gap-2 px-2.5 py-1.5 rounded-xl hover:bg-slate-50 text-slate-700 text-xs font-medium transition cursor-pointer text-right"
                  title="نقل قول"
                >
                  <span className="material-symbols-outlined text-sm text-amber-600 w-5 text-center">format_quote</span>
                  <span>نقل‌قول</span>
                </button>
                <button
                  type="button"
                  onClick={() => applyMarkdownFormat('link')}
                  className="flex items-center gap-2 px-2.5 py-1.5 rounded-xl hover:bg-slate-50 text-slate-700 text-xs font-medium transition cursor-pointer text-right"
                  title="پیوند"
                >
                  <span className="material-symbols-outlined text-sm text-sky-600 w-5 text-center">link</span>
                  <span>پیوند وب</span>
                </button>
              </div>
            )}
          </div>

          <span className="text-[11px] text-slate-400 font-medium hidden sm:inline">
            کلید Enter به خط بعدی می‌رود؛ ارسال با دکمه «ارسال سریع»
          </span>
        </div>
      )}

      {/* Text Area or Live Preview */}
      <form onSubmit={(e) => e.preventDefault()} className="flex flex-col gap-3">
        {isPreviewMode ? (
          <div className="w-full bg-slate-50/70 border border-indigo-200 rounded-xl p-3.5 text-sm min-h-24 max-h-56 overflow-y-auto shadow-inner">
            <div className="text-[11px] font-bold text-indigo-700 mb-2 pb-1 border-b border-indigo-100 flex items-center gap-1">
              <span className="material-symbols-outlined text-xs">preview</span>
              <span>پیش‌نمایش محتوا:</span>
            </div>
            <MarkdownRenderer content={content} />
          </div>
        ) : (
          <textarea
            ref={textareaRef}
            value={content}
            onChange={(e) => setContent(e.target.value)}
            onKeyDown={handleKeyDown}
            onPaste={handlePaste}
            placeholder={
              selectedFiles.length > 0
                ? 'توضیحات یا یادداشت همراه با فایل‌ها را بنویسید (اختیاری)...'
                : 'متن، لینک یا یادداشت بلند با فرمت Markdown (تیترها، چک‌لیست‌ها، کدها) را وارد کنید...'
            }
            className="w-full bg-slate-50/70 border border-slate-200 rounded-xl p-3.5 text-sm focus:outline-none focus:border-indigo-500 focus:bg-white focus:ring-2 focus:ring-indigo-500/10 placeholder-slate-400 resize-none h-24 leading-relaxed text-slate-800 transition shadow-inner font-sans"
          />
        )}

        {/* Selected Files Staging List (Chips) */}
        {selectedFiles.length > 0 && (
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 flex flex-col gap-2.5">
            <div className="flex items-center justify-between text-xs text-slate-500 font-semibold px-1">
              <span className="flex items-center gap-1.5 text-indigo-700">
                <span className="material-symbols-outlined text-sm">attachment</span>
                <span>فایل‌های آماده ارسال ({toPersianDigits(selectedFiles.length)})</span>
              </span>
              <span className="font-mono tabular-nums">{formatBytes(totalFilesSize)}</span>
            </div>

            <div className="flex flex-wrap gap-2 max-h-36 overflow-y-auto pr-1">
              {selectedFiles.map((file, idx) => (
                <div
                  key={`${file.name}-${idx}`}
                  className="flex items-center gap-2 bg-white border border-slate-200/90 rounded-xl px-2.5 py-1.5 text-xs text-slate-800 shadow-2xs group hover:border-indigo-300 transition"
                >
                  <span className="material-symbols-outlined text-sm text-indigo-500">
                    {file.type.startsWith('image/')
                      ? 'image'
                      : file.type.startsWith('video/')
                      ? 'movie'
                      : file.type.startsWith('audio/')
                      ? 'audiotrack'
                      : 'draft'}
                  </span>
                  <span className="font-semibold max-w-[140px] sm:max-w-[200px] truncate ltr-text" dir="ltr">
                    {file.name}
                  </span>
                  <span className="text-[10px] text-slate-400 font-mono tabular-nums">({formatBytes(file.size)})</span>
                  <button
                    type="button"
                    onClick={() => handleRemoveFile(idx)}
                    className="text-slate-400 hover:text-rose-600 p-0.5 rounded transition cursor-pointer"
                    title="حذف از لیست"
                  >
                    <span className="material-symbols-outlined text-sm">close</span>
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Voice Recording Live Bar */}
        {isRecording && (
          <div className="bg-rose-50 border border-rose-200 rounded-xl p-3.5 flex items-center justify-between gap-3 animate-pulse shadow-sm">
            <div className="flex items-center gap-3">
              <span className="flex h-3 w-3 relative">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-rose-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-3 w-3 bg-rose-600"></span>
              </span>
              <span className="text-xs font-bold text-rose-700 font-mono tabular-nums">
                {formatTimer(recordingDuration)}
              </span>
              <span className="text-xs font-bold text-rose-900 hidden sm:inline">
                {isRecordingPaused ? 'ضبط صدا متوقف شده است' : 'در حال ضبط پیام صوتی...'}
              </span>
            </div>

            {/* Simulated Voice Equalizer bars */}
            <div className="flex items-center gap-1 h-5">
              {[40, 75, 100, 60, 90, 45, 80, 100, 65, 30].map((h, i) => (
                <div
                  key={i}
                  className={`w-1 rounded-full bg-rose-500 transition-all duration-150 ${
                    isRecordingPaused ? 'h-1.5' : ''
                  }`}
                  style={{
                    height: isRecordingPaused ? '4px' : `${Math.max(4, (h * ((recordingDuration % 3) + 1)) / 3)}px`,
                  }}
                />
              ))}
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={isRecordingPaused ? resumeVoiceRecording : pauseVoiceRecording}
                className="p-1.5 rounded-lg bg-rose-100 hover:bg-rose-200 text-rose-800 transition cursor-pointer"
                title={isRecordingPaused ? 'ادامه ضبط' : 'مکث'}
              >
                <span className="material-symbols-outlined text-sm">
                  {isRecordingPaused ? 'play_arrow' : 'pause'}
                </span>
              </button>
              <button
                type="button"
                onClick={cancelVoiceRecording}
                className="p-1.5 rounded-lg bg-rose-100 hover:bg-rose-200 text-rose-800 transition cursor-pointer"
                title="حذف و لغو ضبط"
              >
                <span className="material-symbols-outlined text-sm">delete</span>
              </button>
              <button
                type="button"
                onClick={stopVoiceRecording}
                className="flex items-center gap-1 text-xs font-bold text-white bg-rose-600 hover:bg-rose-700 px-3 py-1.5 rounded-lg shadow-xs transition cursor-pointer"
              >
                <span className="material-symbols-outlined text-sm">check</span>
                <span>تکمیل</span>
              </button>
            </div>
          </div>
        )}

        {/* Recorded Audio Preview Ready to attach */}
        {recordedAudioUrl && !isRecording && (
          <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-3 flex flex-col sm:flex-row items-center justify-between gap-3 shadow-2xs">
            <div className="flex items-center gap-3 w-full sm:w-auto">
              <div className="w-9 h-9 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0 shadow-2xs">
                <span className="material-symbols-outlined text-lg">mic</span>
              </div>
              <div className="overflow-hidden">
                <div className="text-xs font-bold text-emerald-950">پیام صوتی ضبط شده آماده ارسال</div>
                <div className="text-[11px] text-emerald-700 font-mono tabular-nums">
                  {formatTimer(recordingDuration)} ({formatBytes(recordedAudioBlob?.size || 0)})
                </div>
              </div>
            </div>

            <audio src={recordedAudioUrl} controls className="h-8 w-full sm:w-56" />

            <div className="flex items-center gap-2 self-end sm:self-auto">
              <button
                type="button"
                onClick={cancelVoiceRecording}
                className="text-xs text-rose-600 hover:underline px-2 py-1 font-bold cursor-pointer"
              >
                حذف صدا
              </button>
              <button
                type="button"
                onClick={handleAttachRecordedAudio}
                className="flex items-center gap-1 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 px-3.5 py-1.5 rounded-xl shadow-xs transition cursor-pointer"
              >
                <span className="material-symbols-outlined text-sm">add</span>
                <span>افزودن به لیست ارسال</span>
              </button>
            </div>
          </div>
        )}

        <div className="flex items-center justify-between pt-1 flex-wrap gap-2">
          {/* File attachment & Mic buttons */}
          <div className="flex items-center gap-2">
            <input
              type="file"
              ref={fileInputRef}
              onChange={handleFileChange}
              multiple
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="flex items-center gap-1.5 text-xs font-bold text-slate-700 hover:text-indigo-600 px-3.5 py-2 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 transition-all cursor-pointer shadow-2xs"
            >
              <span className="material-symbols-outlined text-base text-indigo-500">attach_file</span>
              <span>{selectedFiles.length > 0 ? 'افزودن فایل بیشتر' : 'پیوست فایل'}</span>
            </button>

            {/* Voice Recorder Trigger */}
            <button
              type="button"
              onClick={isRecording ? stopVoiceRecording : startVoiceRecording}
              className={`flex items-center gap-1.5 text-xs font-bold px-3.5 py-2 rounded-xl border transition-all cursor-pointer shadow-2xs ${
                isRecording
                  ? 'bg-rose-600 text-white border-rose-600 animate-pulse'
                  : 'text-slate-700 hover:text-rose-600 border-slate-200 bg-slate-50 hover:bg-slate-100'
              }`}
              title="ضبط صدای مستقیم از میکروفون گوشی یا سیستم"
            >
              <span className={`material-symbols-outlined text-base ${isRecording ? 'text-white' : 'text-rose-500'}`}>mic</span>
              <span>{isRecording ? 'پایان ضبط' : 'ضبط صدا'}</span>
            </button>

            {selectedFiles.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  setSelectedFiles([]);
                  if (fileInputRef.current) fileInputRef.current.value = '';
                }}
                className="text-xs text-rose-600 hover:underline px-2 py-1 font-semibold cursor-pointer"
              >
                لغو همه فایل‌ها
              </button>
            )}
          </div>

          {/* Submit button: Strictly sends only when clicked! */}
          <button
            type="button"
            onClick={() => handleSubmit()}
            disabled={(!content.trim() && selectedFiles.length === 0) || isSubmitting || isUploading || isRecording}
            className="flex items-center gap-2 text-xs sm:text-sm font-bold text-white bg-gradient-to-r from-sky-600 via-indigo-600 to-indigo-700 hover:from-sky-700 hover:to-indigo-800 px-5 sm:px-6 py-2 sm:py-2.5 rounded-xl transition-all shadow-sm hover:shadow active:scale-95 cursor-pointer disabled:opacity-40 disabled:pointer-events-none"
          >
            <span className="material-symbols-outlined text-base">send</span>
            <span>
              {selectedFiles.length > 0
                ? `ارسال ${toPersianDigits(selectedFiles.length)} فایل${content.trim() ? ' با یادداشت' : ''}`
                : 'ارسال سریع'}
            </span>
          </button>
        </div>
      </form>
    </div>
  );
};
