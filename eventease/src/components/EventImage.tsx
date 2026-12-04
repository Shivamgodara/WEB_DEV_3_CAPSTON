import { Calendar } from 'lucide-react';
import { useState } from 'react';

interface EventImageProps {
  src?: string;
  alt: string;
  className?: string;
}

export function EventImage({ src, alt, className = 'w-full h-full object-cover' }: EventImageProps) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-indigo-950 via-indigo-900 to-blue-800 text-white p-6 text-center"
        role="img"
        aria-label={alt}
      >
        <Calendar className="w-8 h-8 text-indigo-200 mb-2" aria-hidden="true" />
        <p className="text-sm font-medium text-indigo-100 line-clamp-2 max-w-[22ch]">{alt}</p>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}
