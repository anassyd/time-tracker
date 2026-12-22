import { cn } from '@/lib/utils';
import { Skeleton as ShadcnSkeleton } from '@/components/shadcn/skeleton';

export function Skeleton({ className }: { className?: string }): React.JSX.Element {
  return <ShadcnSkeleton aria-hidden="true" className={className} />;
}

export function TableSkeleton({ rows = 6, columns = 6 }: { rows?: number; columns?: number }): React.JSX.Element {
  return (
    <div className="space-y-3 p-5" role="status" aria-busy="true">
      {Array.from({ length: rows }, (_, r) => (
        <div key={r} className="flex gap-4">
          {Array.from({ length: columns }, (_, c) => (
            <Skeleton key={c} className={cn('h-5 flex-1', c === 0 && 'max-w-40')} />
          ))}
        </div>
      ))}
    </div>
  );
}
