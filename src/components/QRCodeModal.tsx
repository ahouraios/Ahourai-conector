import React, { useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { toPersianDigits } from '../utils/helpers';

interface QRCodeModalProps {
  isOpen: boolean;
  onClose: () => void;
  roomId: string;
  isLocked?: boolean;
}

export const QRCodeModal: React.FC<QRCodeModalProps> = ({
  isOpen,
  onClose,
  roomId,
  isLocked,
}) => {
  const [copied, setCopied] = useState(false);

  if (!isOpen) return null;

  const currentUrl =
    typeof window !== 'undefined'
      ? `${window.location.origin}${window.location.pathname}?room=${roomId}`
      : `http://localhost:3000/?room=${roomId}`;

  const handleCopyLink = () => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(currentUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="bg-[var(--surface-card)] text-[var(--text-primary)] w-full max-w-md rounded-2xl border border-[var(--border-subtle)] p-5 shadow-2xl relative transition-all"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b border-[var(--border-inner)]">
          <div className="flex items-center gap-2.5">
            <span className="flex items-center justify-center w-8 h-8 rounded-lg bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-300 border border-indigo-200/70 dark:border-indigo-800/70">
              <span className="material-symbols-outlined text-[16px]">qr_code_scanner</span>
            </span>
            <h3 className="font-bold text-[var(--text-primary)] text-xs sm:text-sm">
              اتصال سریع با موبایل
            </h3>
          </div>
          <button
            onClick={onClose}
            className="text-[var(--text-muted)] hover:text-[var(--text-primary)] p-1.5 rounded-xl border border-[var(--border-inner)] bg-[var(--surface-subtle)] hover:bg-[var(--surface-hover)] transition-colors cursor-pointer"
          >
            <span className="material-symbols-outlined text-[16px]">close</span>
          </button>
        </div>

        {/* QR Code Canvas */}
        <div className="py-4 flex flex-col items-center justify-center">
          {/* QR code itself always needs a pure white background so scanners can read it in Dark Mode too */}
          <div className="p-3.5 bg-white rounded-2xl border border-[var(--border-subtle)] shadow-2xs mb-3.5">
            <QRCodeSVG
              value={currentUrl}
              size={180}
              level="H"
              includeMargin={false}
            />
          </div>
          <div className="flex items-center gap-2 text-[11px] text-[var(--text-secondary)] bg-[var(--surface-subtle)] px-3.5 py-2 rounded-xl border border-[var(--border-inner)]">
            <span className="material-symbols-outlined text-[14px] text-indigo-600 dark:text-indigo-400">
              {isLocked ? 'lock' : 'info'}
            </span>
            <span>
              {isLocked
                ? 'این اتاق قفل است؛ مهمان پس از اسکن باید رمز عبور را وارد کند.'
                : 'دوربین گوشی را روبه‌روی بارکد بگیرید تا مستقیم وارد شوید'}
            </span>
          </div>
        </div>

        {/* URL Box & Room ID */}
        <div className="space-y-2.5">
          <div className="bg-[var(--surface-subtle)] rounded-xl p-2.5 border border-[var(--border-inner)] flex items-center justify-between gap-2">
            <span
              className="text-[11px] text-[var(--text-secondary)] truncate max-w-[240px] ltr-text font-mono"
              dir="ltr"
            >
              {currentUrl}
            </span>
            <button
              onClick={handleCopyLink}
              className="text-[11px] text-indigo-600 dark:text-indigo-300 hover:text-indigo-800 dark:hover:text-indigo-200 font-bold hover:underline flex items-center gap-1 shrink-0 cursor-pointer"
            >
              <span className="material-symbols-outlined text-[14px]">
                {copied ? 'check' : 'content_copy'}
              </span>
              <span>{copied ? 'کپی شد!' : 'کپی لینک'}</span>
            </button>
          </div>

          <div className="text-center pt-0.5">
            <span className="text-[11px] text-[var(--text-muted)] font-medium">شناسه اختصاصی اتاق: </span>
            <span className="text-[11px] font-bold text-indigo-600 dark:text-indigo-300 font-mono tabular-nums">
              #{toPersianDigits(roomId)}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
