import React, { useState } from 'react';

export interface BrandLogoProps {
  /** Responsive size preset */
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
  alt?: string;
  /** Render inside a crisp Himalayan Emerald Liquid Glass badge container */
  framed?: boolean;
}

const SIZE_MAP: Record<NonNullable<BrandLogoProps['size']>, string> = {
  xs: 'h-8 w-8',
  sm: 'h-9 w-9 sm:h-10 sm:w-10',
  md: 'h-11 w-11 sm:h-12 sm:w-12',
  lg: 'h-14 w-14 sm:h-16 sm:w-16',
  xl: 'h-20 w-20 sm:h-24 sm:w-24',
};

/**
 * Official My Smart School Nepal Logo (Stitch Liquid Glass edition)
 * Falls back cleanly to bundled PNG if needed, with zero stretching or distortion.
 */
export const BrandLogo: React.FC<BrandLogoProps> = ({
  size = 'md',
  className = '',
  alt = 'My Smart School Nepal Logo',
  framed = false,
}) => {
  const [src, setSrc] = useState('./stitch/my_smart_school_nepal_logo.jpeg');
  const baseSize = SIZE_MAP[size];

  const img = (
    <img
      src={src}
      alt={alt}
      decoding="async"
      draggable={false}
      referrerPolicy="no-referrer"
      onError={() => {
        if (src !== './my-smart-school-logo.png') {
          setSrc('./my-smart-school-logo.png');
        }
      }}
      className={`${framed ? 'h-full w-full rounded-xl' : `${baseSize} rounded-xl`} aspect-square shrink-0 object-cover select-none ${framed ? '' : className}`}
    />
  );

  if (!framed) {
    return img;
  }

  return (
    <div
      className={`${baseSize} flex shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-white p-1 shadow-sm ring-1 ring-[#BDC9C6]/80 dark:bg-[#1C201F] dark:ring-[#3E4947] ${className}`}
    >
      {img}
    </div>
  );
};
