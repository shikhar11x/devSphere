import { forwardRef, type SelectHTMLAttributes } from 'react';
import { cn } from '@/lib/utils';

interface Props extends SelectHTMLAttributes<HTMLSelectElement> {
  invalid?: boolean;
}

export const Select = forwardRef<HTMLSelectElement, Props>(({ className, invalid, children, ...rest }, ref) => (
  <select
    ref={ref}
    aria-invalid={invalid || undefined}
    className={cn(
      'h-10 w-full rounded-md border bg-canvas px-3 text-sm text-fg transition-colors',
      invalid ? 'border-danger' : 'border-line hover:border-muted/40 focus:border-primary',
      className,
    )}
    {...rest}
  >
    {children}
  </select>
));
Select.displayName = 'Select';