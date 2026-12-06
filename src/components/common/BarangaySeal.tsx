import React, { useState } from 'react';

interface BarangaySealProps {
  size?: number;
  className?: string;
}

const OFFICIAL_SEAL_SRC = '/assets/aistudio/FB_IMG_17962035319320993_8b142bc9.jpg';

export const BarangaySeal: React.FC<BarangaySealProps> = ({ size = 48, className = '' }) => {
  const [imgError, setImgError] = useState(false);

  if (imgError) {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 120 120"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={`rounded-full shrink-0 ${className}`}
        aria-label="Official Seal of Barangay Lias, Marilao, Bulacan"
      >
        <circle cx="60" cy="60" r="57" fill="#ECFDF5" stroke="#15803D" strokeWidth="4" />
        <circle cx="60" cy="60" r="46" fill="#FFFFFF" stroke="#166534" strokeWidth="1.5" />
        <text
          x="60"
          y="58"
          textAnchor="middle"
          fill="#14532D"
          fontSize="12"
          fontWeight="700"
          fontFamily="Plus Jakarta Sans, sans-serif"
        >
          BRGY. LIAS
        </text>
        <text
          x="60"
          y="73"
          textAnchor="middle"
          fill="#15803D"
          fontSize="8"
          fontWeight="600"
          fontFamily="Plus Jakarta Sans, sans-serif"
        >
          MARILAO
        </text>
      </svg>
    );
  }

  return (
    <img
      src={OFFICIAL_SEAL_SRC}
      alt="Official Seal of Barangay Lias, Marilao, Bulacan"
      width={size}
      height={size}
      style={{ width: size, height: size }}
      referrerPolicy="no-referrer"
      onError={() => setImgError(true)}
      className={`rounded-full object-contain bg-white border border-emerald-200 shrink-0 ${className}`}
    />
  );
};
