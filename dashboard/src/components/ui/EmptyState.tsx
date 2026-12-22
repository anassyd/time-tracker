import type { ReactNode } from 'react';
import { Inbox } from 'lucide-react';

export function EmptyState({
  message,
  icon,
  action,
}: {
  message: string;
  icon?: ReactNode;
  action?: ReactNode;
}): React.JSX.Element {
  return (
    <div className="flex flex-col items-center justify-center gap-3 px-6 py-12 text-center">
      <div className="flex size-12 items-center justify-center rounded-2xl border border-white/80 bg-white/60 text-blue-500 shadow-sm dark:border-white/10 dark:bg-white/5 dark:text-blue-300">
        {icon ?? <Inbox className="size-6" aria-hidden="true" />}
      </div>
      <p className="text-sm text-slate-600 dark:text-slate-400">{message}</p>
      {action}
    </div>
  );
}
