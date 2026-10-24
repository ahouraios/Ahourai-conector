import React, { useState } from 'react';

interface AhouraiLogoProps {
  className?: string;
  size?: number;
  logoUrl?: string;
  onClick?: () => void;
  title?: string;
}

export const AhouraiLogo: React.FC<AhouraiLogoProps> = ({
  className = 'w-9 h-9',
  size = 36,
  logoUrl,
  onClick,
  title = 'تغییر یا مدیریت لوگوی سامانه',
}) => {
  const [imageError, setImageError] = useState(false);

  // If a custom logoUrl is passed or default to /api/app-icon
  const effectiveSrc = logoUrl || '/api/app-icon';

  return (
    <div
      onClick={onClick}
      title={onClick ? title : undefined}
      className={`relative flex items-center justify-center rounded-xl overflow-hidden shadow-xs shrink-0 select-none group ${
        onClick ? 'cursor-pointer hover:ring-2 hover:ring-indigo-400 hover:scale-105 transition-all' : ''
      } ${className}`}
      style={{ width: size, height: size }}
    >
      {!imageError ? (
        <img
          src={effectiveSrc}
          alt="لوگوی سامانه رابط اهورایی"
          onError={() => {
            if (effectiveSrc !== '/logo.svg') {
              // Try fallback to public svg
              setImageError(true);
            }
          }}
          className="w-full h-full object-contain p-0.5"
        />
      ) : (
        <svg
          width={size}
          height={size}
          viewBox="0 0 48 48"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="w-full h-full"
        >
          <rect width="48" height="48" rx="12" fill="url(#logo_grad_svg)" />
          {/* Ahourai Wings / Connector Monogram */}
          <path
            d="M14 24C14 18.4772 18.4772 14 24 14C29.5228 14 34 18.4772 34 24"
            stroke="white"
            strokeWidth="3.5"
            strokeLinecap="round"
          />
          <path
            d="M19 28C19 25.2386 21.2386 23 24 23C26.7614 23 29 25.2386 29 28"
            stroke="#A5F3FC"
            strokeWidth="3.5"
            strokeLinecap="round"
          />
          <circle cx="24" cy="33" r="2.5" fill="#FDE047" />
          <defs>
            <linearGradient id="logo_grad_svg" x1="0" y1="0" x2="48" y2="48" gradientUnits="userSpaceOnUse">
              <stop stopColor="#00687A" />
              <stop offset="0.5" stopColor="#06B6D4" />
              <stop offset="1" stopColor="#0D9488" />
            </linearGradient>
          </defs>
        </svg>
      )}
    </div>
  );
};
