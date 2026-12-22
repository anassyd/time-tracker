import { forwardRef } from 'react';
import type { ButtonHTMLAttributes } from 'react';
import { cn } from '@/lib/utils';

/** Square 36px glass icon button from the reference header. */
export const GlassIconButton = forwardRef<HTMLButtonElement, ButtonHTMLAttributes<HTMLButtonElement> & { 'aria-label': string }>(
  function GlassIconButton({ className, type = 'button', ...rest }, ref) {
    return (
      <button
        ref={ref}
        type={type}
        className={cn(
          'relative inline-flex size-9 shrink-0 items-center justify-center rounded-xl border border-white/70 bg-white/55 text-slate-600 shadow-sm backdrop-blur-md transition-colors hover:bg-white/80 hover:text-slate-900 focus-visible:ring-[3px] focus-visible:ring-blue-500/40 focus-visible:outline-none dark:border-white/10 dark:bg-white/5 dark:text-slate-300 dark:hover:bg-white/10 dark:hover:text-white',
          className,
        )}
        {...rest}
      />
    );
  },
);
