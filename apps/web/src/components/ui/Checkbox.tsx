import { forwardRef, type InputHTMLAttributes } from 'react';

interface Props extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type'> {
  label: string;
  description?: string;
}

export const Checkbox = forwardRef<HTMLInputElement, Props>(({ label, description, ...rest }, ref) => (
  <label className="flex cursor-pointer items-start gap-3 rounded-md border border-line bg-canvas p-3 transition-colors hover:border-muted/40 has-[:checked]:border-primary/60">
    <input ref={ref} type="checkbox" className="mt-0.5 size-4 shrink-0 accent-primary" {...rest} />
    <span>
      <span className="block text-sm font-medium">{label}</span>
      {description && <span className="block text-xs text-muted">{description}</span>}
    </span>
  </label>
));
Checkbox.displayName = 'Checkbox';