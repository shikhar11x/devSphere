import { forwardRef, type TextareaHTMLAttributes } from 'react';
import { cn } from '@/lib/utils';

interface Props extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  invalid?: boolean;
}

export const Textarea = forwardRef<HTMLTextAreaElement, Props>(({ className, invalid, ...rest }, ref) => (
  <textarea
    ref={ref}
    aria-invalid={invalid || undefined}
    className={cn(
      'min-h-24 w-full resize-y rounded-md border bg-canvas px-3 py-2 text-sm text-fg transition-colors placeholder:text-muted/70',
      invalid ? 'border-danger' : 'border-line hover:border-muted/40 focus:border-primary',
      className,
    )}
    {...rest}
  />
));
Textarea.displayName = 'Textarea';