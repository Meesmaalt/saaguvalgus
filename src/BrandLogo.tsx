import React from 'react';

interface BrandLogoProps {
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

export const BrandLogo: React.FC<BrandLogoProps> = ({ size = 'md', className = '' }) => {
  const textSize =
    size === 'sm'
      ? 'text-xl sm:text-[1.35rem]'
      : size === 'lg'
        ? 'text-3xl sm:text-4xl'
        : 'text-[1.45rem] sm:text-[1.65rem]';

  return (
    <span
      className={`brand-logo inline-flex items-baseline select-none font-editorial font-semibold tracking-[-0.015em] text-[#16472A] whitespace-nowrap leading-none ${textSize} ${className}`}
    >
      Saagu Valgus
    </span>
  );
};
