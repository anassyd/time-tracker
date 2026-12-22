import { cn } from '@/lib/utils';
import { Avatar, AvatarFallback } from '@/components/shadcn/avatar';

const GRADIENTS = [
  'from-sky-200 to-blue-300 text-blue-800',
  'from-violet-200 to-fuchsia-200 text-violet-800',
  'from-amber-100 to-orange-200 text-orange-800',
  'from-emerald-100 to-teal-200 text-teal-800',
  'from-rose-100 to-pink-200 text-rose-800',
  'from-indigo-200 to-purple-200 text-indigo-800',
] as const;

export function initialsOf(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join('');
}

function hashOf(value: string): number {
  let hash = 0;
  for (let i = 0; i < value.length; i += 1) hash = (hash * 31 + value.charCodeAt(i)) >>> 0;
  return hash;
}

/** Initials avatar with a stable pastel gradient and an optional presence dot. */
export function PersonAvatar({
  name,
  className,
  status,
}: {
  name: string;
  className?: string;
  status?: 'online' | 'break' | undefined;
}): React.JSX.Element {
  const gradient = GRADIENTS[hashOf(name) % GRADIENTS.length];
  return (
    <span className="relative inline-flex shrink-0">
      <Avatar className={cn('size-8 ring-2 ring-white/80 dark:ring-white/10', className)}>
        <AvatarFallback className={cn('bg-gradient-to-br', gradient)}>{initialsOf(name)}</AvatarFallback>
      </Avatar>
      {status ? (
        <span
          className={cn(
            'absolute -end-0.5 -bottom-0.5 size-2.5 rounded-full ring-2 ring-white dark:ring-slate-900',
            status === 'online' ? 'bg-green-500' : 'bg-amber-400',
          )}
          aria-hidden="true"
        />
      ) : null}
    </span>
  );
}
