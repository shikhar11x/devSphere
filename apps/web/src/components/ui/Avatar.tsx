import { cn } from '@/lib/utils';

interface Props {
  name: string;
  src?: string | null;
  /** Size and text classes, e.g. "size-9 text-xs" */
  className?: string;
}

export function Avatar({ name, src, className }: Props) {
  const initials = name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]!.toUpperCase())
    .join('');

  if (src) return <img src={src} alt="" className={cn('rounded-full bg-elevated object-cover', className)} />;
  return (
    <span
      aria-hidden
      className={cn('inline-grid shrink-0 place-items-center rounded-full border border-line bg-elevated font-medium text-muted', className)}
    >
      {initials || '?'}
    </span>
  );
}