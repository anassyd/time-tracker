import type { ComponentProps } from 'react';
import { cn } from '@/lib/utils';

export const inputClassName =
  'flex h-9 w-full min-w-0 rounded-lg border border-white/80 bg-white/70 px-3 py-1 text-sm text-slate-900 shadow-xs backdrop-blur-sm transition-[color,box-shadow] outline-none placeholder:text-slate-500 focus-visible:border-blue-500 focus-visible:ring-[3px] focus-visible:ring-blue-500/25 disabled:cursor-not-allowed disabled:opacity-60 aria-invalid:border-rose-500 aria-invalid:ring-rose-500/20 dark:border-white/10 dark:bg-white/5 dark:text-slate-100 dark:placeholder:text-slate-400 dark:[color-scheme:dark]';

export function Input({ className, type, ...props }: ComponentProps<'input'>): React.JSX.Element {
  return <input type={type} data-slot="input" className={cn(inputClassName, className)} {...props} />;
}
