import { forwardRef, type InputHTMLAttributes } from 'react';
import { cn } from '@/lib/utils';

interface Props extends InputHTMLAttributes<HTMLInputElement> {
  invalid?: boolean;
}

export const Input = forwardRef<HTMLInputElement, Props>(({ className, invalid, ...rest }, ref) => (
  <input
    ref={ref}
    aria-invalid={invalid || undefined}
    className={cn(
      'h-10 w-full rounded-md border bg-canvas px-3 text-sm text-fg transition-colors placeholder:text-muted/70',
      invalid ? 'border-danger' : 'border-line hover:border-muted/40 focus:border-primary',
      className,
    )}
    {...rest}
  />
));
Input.displayName = 'Input';