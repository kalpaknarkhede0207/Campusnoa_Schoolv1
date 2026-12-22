'use client';

import React from 'react';
import Image from 'next/image';

export function CampusNoaLogo({
  variant = 'light',
  compact = false,
  customLogoUrl,
  schoolName,
}: {
  variant?: 'light' | 'dark';
  compact?: boolean;
  customLogoUrl?: string | null;
  schoolName?: string | null;
}) {
  const isDark = variant === 'dark';
  const hasCustomLogo = Boolean(customLogoUrl && customLogoUrl.trim().length > 0);
  const src = hasCustomLogo ? customLogoUrl! : '/campusnoa-logo.png';
  const alt = hasCustomLogo && schoolName ? schoolName : 'CampusNoa — School ERP Platform';

  const imgEl = hasCustomLogo ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt={alt}
      className={
        compact
          ? 'max-h-[46px] w-auto max-w-[204px] object-contain block'
          : 'max-h-[68px] w-auto max-w-[232px] object-contain block'
      }
    />
  ) : (
    <Image
      src={src}
      alt={alt}
      width={1440}
      height={415}
      priority
      unoptimized
      className={
        isDark
          ? compact
            ? 'w-full max-w-[204px] h-auto object-contain block'
            : 'w-full max-w-[232px] h-auto object-contain block'
          : compact
            ? 'h-11 w-auto max-w-full object-contain block'
            : 'h-16 sm:h-[70px] w-auto max-w-full object-contain block'
      }
    />
  );

  if (isDark) {
    return (
      <div className="bg-white rounded-xl px-2.5 py-2 shadow-sm border border-white/25 w-full flex items-center justify-center select-none">
        {imgEl}
      </div>
    );
  }

  return <div className="inline-flex items-center select-none">{imgEl}</div>;
}
