import React from 'react';

export interface BrandLogoProps {
  /** Responsive size preset */
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
  alt?: string;
  /** Render inside a subtle rounded crisp container (default: false for transparent badge look) */
  framed?: boolean;
}

const SIZE_MAP: Record<NonNullable<BrandLogoProps['size']>, string> = {
  xs: 'h-8 w-8',
  sm: 'h-9 w-9 sm:h-10 sm:w-10',
  md: 'h-11 w-11 sm:h-12 sm:w-12',
  lg: 'h-14 w-14 sm:h-16 sm:w-16',
  xl: 'h-18 w-18 sm:h-20 sm:w-20',
};

/**
 * Official MY SMART SCHOOL Brand Logo — preserves original high-resolution PNG clarity,
 * 1:1 aspect ratio (object-contain), zero stretching or blur across all viewports.
 */
export const BrandLogo: React.FC<BrandLogoProps> = ({
  size = 'md',
  className = '',
  alt = 'MY SMART SCHOOL Logo',
  framed = false,
}) => {
  const baseSize = SIZE_MAP[size];
  const img = (
    <img
      src="./my-smart-school-logo.png"
      alt={alt}
      decoding="async"
      draggable={false}
      className={`${framed ? 'h-full w-full' : baseSize} aspect-square shrink-0 object-contain select-none ${framed ? '' : className}`}
    />
  );

  if (!framed) {
    return img;
  }

  return (
    <div
      className={`${baseSize} flex shrink-0 items-center justify-center rounded-2xl bg-white p-1 shadow-xs ring-1 ring-sky-200/80 dark:bg-slate-800 dark:ring-slate-700 ${className}`}
    >
      {img}
    </div>
  );
};
