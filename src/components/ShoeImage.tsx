import { useState } from 'react';
import { Footprints } from 'lucide-react';

interface ShoeImageProps {
  src: string;
  alt: string;
  className?: string;
  fallbackTitle?: string;
}

export function ShoeImage({ src, alt, className = '', fallbackTitle }: ShoeImageProps) {
  const [failed, setFailed] = useState(false);

  if (failed || !src) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-[#1C1C1F] text-[#A1A1AA] ${className}`}
        role="img"
        aria-label={alt}
      >
        <Footprints className="w-8 h-8 stroke-[1.5] opacity-60 mb-2" />
        {fallbackTitle ? (
          <span className="text-xs font-medium tracking-tight text-center px-4">
            {fallbackTitle}
          </span>
        ) : null}
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      loading="lazy"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}
