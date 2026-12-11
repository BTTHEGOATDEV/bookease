import React, { useState } from 'react';
import { getInitials } from '../utils/formatters';

interface StaffAvatarProps {
  src: string;
  name: string;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<StaffAvatarProps['size']>, string> = {
  xs: 'h-6 w-6 text-[10px]',
  sm: 'h-8 w-8 text-xs',
  md: 'h-10 w-10 text-sm',
  lg: 'h-12 w-12 text-base',
  xl: 'h-16 w-16 text-lg',
};

export const StaffAvatar: React.FC<StaffAvatarProps> = ({
  src,
  name,
  size = 'md',
  className = '',
}) => {
  const [failed, setFailed] = useState(false);

  if (failed || !src) {
    return (
      <div
        className={`${SIZE_CLASSES[size]} ${className} rounded-full bg-[#EDE9FE] text-[#5B21B6] font-semibold flex items-center justify-center shrink-0 border border-[#DDD6FE] select-none`}
        aria-label={name}
      >
        {getInitials(name)}
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={name}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={`${SIZE_CLASSES[size]} ${className} rounded-full object-cover shrink-0 border border-slate-200 bg-[#F5F3FF]`}
    />
  );
};
