import { useState } from 'react';

interface TeamLogoProps {
  src: string | null;
  name: string;
  abbreviation: string;
  size?: 'sm' | 'md' | 'lg';
}

const SIZE_CLASSES: Record<'sm' | 'md' | 'lg', string> = {
  sm: 'w-5 h-5 text-[9px]',
  md: 'w-7 h-7 text-[10px]',
  lg: 'w-11 h-11 text-xs',
};

export function TeamLogo({ src, name, abbreviation, size = 'md' }: TeamLogoProps) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <span
        aria-label={name}
        className={`${SIZE_CLASSES[size]} inline-flex items-center justify-center rounded-md bg-slate-100 border border-slate-200 font-mono font-semibold text-slate-700 shrink-0 select-none`}
      >
        {abbreviation.slice(0, 3).toUpperCase()}
      </span>
    );
  }

  return (
    <img
      src={src}
      alt={`Escudo de ${name}`}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={`${SIZE_CLASSES[size]} object-contain shrink-0 select-none`}
    />
  );
}
