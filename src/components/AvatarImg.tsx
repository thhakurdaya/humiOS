import { useState } from 'react';

interface AvatarImgProps {
  src?: string;
  name: string;
  sizeClass?: string;
}

export function AvatarImg({ src, name, sizeClass = 'w-9 h-9' }: AvatarImgProps) {
  const [failed, setFailed] = useState(false);
  const initials = name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? '')
    .join('');

  if (!src || failed) {
    return (
      <div
        className={`${sizeClass} rounded-md bg-[#E8EEF4] text-[#0F4C81] font-medium text-xs flex items-center justify-center shrink-0 select-none`}
        aria-label={name}
      >
        {initials || '?'}
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={name}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={`${sizeClass} rounded-md object-cover object-top shrink-0 border border-[#E4E7EC]`}
    />
  );
}
