import type { ComponentProps } from 'react';
import { Slot } from 'radix-ui';
import { cva } from 'class-variance-authority';
import type { VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

/** Soft pills from the reference ("Priority" chips): tinted background, saturated text. */
export const badgeVariants = cva(
  'inline-flex w-fit shrink-0 items-center justify-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-medium whitespace-nowrap [&>svg]:pointer-events-none [&>svg]:size-3',
  {
    variants: {
      variant: {
        default: 'bg-blue-100 text-blue-700 dark:bg-blue-500/20 dark:text-blue-200',
        secondary: 'bg-slate-100 text-slate-700 dark:bg-white/10 dark:text-slate-200',
        success: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-200',
        warning: 'bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-200',
        destructive: 'bg-rose-100 text-rose-700 dark:bg-rose-500/20 dark:text-rose-200',
        violet: 'bg-violet-100 text-violet-700 dark:bg-violet-500/20 dark:text-violet-200',
        outline: 'border border-slate-300 text-slate-700 dark:border-white/15 dark:text-slate-200',
      },
    },
    defaultVariants: { variant: 'default' },
  },
);

export function Badge({
  className,
  variant,
  asChild = false,
  ...props
}: ComponentProps<'span'> & VariantProps<typeof badgeVariants> & { asChild?: boolean }): React.JSX.Element {
  const Comp = asChild ? Slot.Root : 'span';
  return <Comp data-slot="badge" className={cn(badgeVariants({ variant }), className)} {...props} />;
}
