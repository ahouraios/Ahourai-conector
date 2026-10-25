import React, { useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { toPersianDigits, copyToClipboard } from '../utils/helpers';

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

  const handleCopyLink = async () => {
    const ok = await copyToClipboard(currentUrl);
    if (ok) {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="bg-white w-full max-w-md rounded-2xl border border-slate-200 p-6 shadow-2xl relative transition-all"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between pb-3.5 border-b border-slate-200">
          <div className="flex items-center gap-2.5">
            <span className="flex items-center justify-center w-8 h-8 rounded-lg bg-indigo-50 text-indigo-600">
              <span className="material-symbols-outlined text-lg">qr_code_scanner</span>
            </span>
            <h3 className="font-bold text-slate-900 text-base">
              اتصال سریع با موبایل
            </h3>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-slate-700 p-1 rounded-lg hover:bg-slate-100 transition-colors cursor-pointer"
          >
            <span className="material-symbols-outlined">close</span>
          </button>
        </div>

        {/* QR Code Canvas */}
        <div className="py-5 flex flex-col items-center justify-center">
          <div className="p-4 bg-white rounded-2xl border border-slate-200 shadow-sm mb-4">
            <QRCodeSVG
              value={currentUrl}
              size={192}
              level="H"
              includeMargin={false}
            />
          </div>
          <div className="flex items-center gap-2 text-xs text-slate-600 bg-slate-50 px-4 py-2 rounded-xl border border-slate-200">
            <span className="material-symbols-outlined text-sm text-indigo-600">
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
        <div className="space-y-3">
          <div className="bg-slate-50 rounded-xl p-3 border border-slate-200 flex items-center justify-between gap-2 shadow-inner">
            <span
              className="text-xs text-slate-600 truncate max-w-[240px] ltr-text font-mono"
              dir="ltr"
            >
              {currentUrl}
            </span>
            <button
              onClick={handleCopyLink}
              className="text-xs text-indigo-600 hover:text-indigo-800 font-bold hover:underline flex items-center gap-1 shrink-0 cursor-pointer"
            >
              <span className="material-symbols-outlined text-sm">
                {copied ? 'check' : 'content_copy'}
              </span>
              <span>{copied ? 'کپی شد!' : 'کپی لینک'}</span>
            </button>
          </div>

          <div className="text-center pt-1">
            <span className="text-xs text-slate-500 font-medium">شناسه اختصاصی اتاق: </span>
            <span className="text-xs font-bold text-indigo-600 font-mono tabular-nums">
              #{toPersianDigits(roomId)}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
