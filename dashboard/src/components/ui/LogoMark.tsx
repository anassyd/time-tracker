import { useId } from 'react';
import { cn } from '@/lib/utils';

/** Original Time Tracker mark: a gradient clock face with a "T"-shaped hand pair. */
export function LogoMark({ className }: { className?: string }): React.JSX.Element {
  const gradientId = useId();
  return (
    <svg viewBox="0 0 40 40" className={cn('size-9 shrink-0', className)} aria-hidden="true">
      <defs>
        <linearGradient id={gradientId} x1="4" y1="36" x2="36" y2="4" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#2563eb" />
          <stop offset="0.55" stopColor="#4f46e5" />
          <stop offset="1" stopColor="#7c3aed" />
        </linearGradient>
      </defs>
      <path
        d="M20 3.5a16.5 16.5 0 1 1-11.67 4.83"
        fill="none"
        stroke={`url(#${gradientId})`}
        strokeWidth="5"
        strokeLinecap="round"
      />
      <path d="M12.5 13h15" stroke={`url(#${gradientId})`} strokeWidth="4.5" strokeLinecap="round" />
      <path d="M20 13v13" stroke={`url(#${gradientId})`} strokeWidth="4.5" strokeLinecap="round" />
      <circle cx="29.5" cy="26.5" r="3" fill="#60a5fa" />
    </svg>
  );
}
