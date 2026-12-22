import type { ReactNode } from 'react';
import { Badge as ShadcnBadge } from '@/components/shadcn/badge';

export type BadgeTone = 'neutral' | 'brand' | 'success' | 'warning' | 'danger' | 'info';

const VARIANTS = {
  neutral: 'secondary',
  brand: 'default',
  success: 'success',
  warning: 'warning',
  danger: 'destructive',
  info: 'violet',
} as const satisfies Record<BadgeTone, string>;

export function Badge({
  tone = 'neutral',
  icon,
  children,
  className,
}: {
  tone?: BadgeTone;
  icon?: ReactNode;
  children: ReactNode;
  className?: string;
}): React.JSX.Element {
  return (
    <ShadcnBadge variant={VARIANTS[tone]} className={className}>
      {icon}
      {children}
    </ShadcnBadge>
  );
}
