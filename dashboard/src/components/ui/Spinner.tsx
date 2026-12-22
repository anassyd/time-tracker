import { LoaderCircle } from 'lucide-react';
import { cn } from '../../lib/cn';

export function Spinner({ className }: { className?: string }): React.JSX.Element {
  return <LoaderCircle aria-hidden="true" className={cn('size-4 animate-spin', className)} />;
}

export function FullPageSpinner(): React.JSX.Element {
  return (
    <div className="flex min-h-screen items-center justify-center" role="status" aria-busy="true">
      <Spinner className="size-8 text-blue-600" />
    </div>
  );
}
