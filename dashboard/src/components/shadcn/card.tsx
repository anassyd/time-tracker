import type { ComponentProps } from 'react';
import { cn } from '@/lib/utils';

export function Card({ className, ...props }: ComponentProps<'div'>): React.JSX.Element {
  return (
    <div
      data-slot="card"
      className={cn('glass flex flex-col rounded-[18px] text-card-foreground', className)}
      {...props}
    />
  );
}

export function CardHeader({ className, ...props }: ComponentProps<'div'>): React.JSX.Element {
  return (
    <div
      data-slot="card-header"
      className={cn('flex flex-wrap items-center justify-between gap-3 px-5 pt-4 pb-3', className)}
      {...props}
    />
  );
}

export function CardTitle({ className, ...props }: ComponentProps<'h2'>): React.JSX.Element {
  return (
    <h2
      data-slot="card-title"
      className={cn('text-sm leading-none font-semibold text-slate-800 dark:text-slate-100', className)}
      {...props}
    />
  );
}

export function CardDescription({ className, ...props }: ComponentProps<'p'>): React.JSX.Element {
  return <p data-slot="card-description" className={cn('text-xs text-slate-600 dark:text-slate-400', className)} {...props} />;
}

export function CardAction({ className, ...props }: ComponentProps<'div'>): React.JSX.Element {
  return <div data-slot="card-action" className={cn('flex items-center gap-2', className)} {...props} />;
}

export function CardContent({ className, ...props }: ComponentProps<'div'>): React.JSX.Element {
  return <div data-slot="card-content" className={cn('px-5 pb-5', className)} {...props} />;
}

export function CardFooter({ className, ...props }: ComponentProps<'div'>): React.JSX.Element {
  return <div data-slot="card-footer" className={cn('flex items-center px-5 pb-5', className)} {...props} />;
}
