import React from 'react';

interface PageLoaderProps {
  label?: string;
  fullScreen?: boolean;
}

export default function PageLoader({ label = 'Loading...', fullScreen = true }: PageLoaderProps) {
  return (
    <div
      className={`flex flex-col items-center justify-center gap-4 ${
        fullScreen ? 'min-h-screen' : 'min-h-[260px]'
      }`}
    >
      <div className="flex items-end gap-1.5 h-10" aria-label={label}>
        {[0, 1, 2, 3, 4].map((i) => (
          <span
            key={i}
            className="w-1.5 rounded-full bg-gradient-to-t from-[#065F46] to-[#00A86B] animate-pulse"
            style={{
              height: `${[18, 30, 38, 28, 18][i]}px`,
              animationDelay: `${i * 140}ms`,
              animationDuration: '950ms',
            }}
          />
        ))}
      </div>
      {label && <p className="text-xs font-bold tracking-wide text-slate-500">{label}</p>}
    </div>
  );
}
