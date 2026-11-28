import { useId } from 'react';
import { cn } from '@/lib/utils';

/** First-draft orbital mark: a core node, two crossing orbits, one satellite. */
export function LogoMark({ className }: { className?: string }) {
  const id = useId().replace(/:/g, '');
  return (
    <svg viewBox="0 0 32 32" fill="none" className={className} role="img" aria-label="DevSphere">
      <defs>
        <linearGradient id={id} x1="4" y1="28" x2="28" y2="4" gradientUnits="userSpaceOnUse">
          <stop stopColor="#8B5CF6" />
          <stop offset="1" stopColor="#3B82F6" />
        </linearGradient>
      </defs>
      <ellipse cx="16" cy="16" rx="12.5" ry="5.5" transform="rotate(-35 16 16)" stroke={`url(#${id})`} strokeWidth="2" />
      <ellipse cx="16" cy="16" rx="12.5" ry="5.5" transform="rotate(35 16 16)" stroke={`url(#${id})`} strokeWidth="2" opacity="0.45" />
      <circle cx="16" cy="16" r="3.2" fill="#8B5CF6" />
      <circle cx="26.2" cy="8.8" r="2.2" fill="#3B82F6" />
    </svg>
  );
}

export function Wordmark({ className }: { className?: string }) {
  return (
    <span className={cn('text-[17px] font-semibold tracking-tight', className)}>
      Dev<span className="text-primary">Sphere</span>
    </span>
  );
}

export function Logo({ className }: { className?: string }) {
  return (
    <span className={cn('inline-flex items-center gap-2.5', className)}>
      <LogoMark className="size-7" />
      <Wordmark />
    </span>
  );
}