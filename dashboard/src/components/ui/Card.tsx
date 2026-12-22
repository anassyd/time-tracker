import type { HTMLAttributes, ReactNode } from 'react';
import { Card as ShadcnCard, CardAction, CardDescription, CardHeader as ShadcnCardHeader, CardTitle } from '@/components/shadcn/card';

export function Card(props: HTMLAttributes<HTMLDivElement>): React.JSX.Element {
  return <ShadcnCard {...props} />;
}

export function CardHeader({
  title,
  subtitle,
  actions,
}: {
  title: ReactNode;
  subtitle?: ReactNode;
  actions?: ReactNode;
}): React.JSX.Element {
  return (
    <ShadcnCardHeader className="border-b border-white/60 pb-4 dark:border-white/10">
      <div className="min-w-0 space-y-1.5">
        <CardTitle>{title}</CardTitle>
        {subtitle ? <CardDescription>{subtitle}</CardDescription> : null}
      </div>
      {actions ? <CardAction className="flex-wrap">{actions}</CardAction> : null}
    </ShadcnCardHeader>
  );
}
