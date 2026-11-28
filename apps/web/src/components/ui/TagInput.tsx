import { X } from 'lucide-react';
import { useState, type KeyboardEvent } from 'react';
import { cn } from '@/lib/utils';

interface Props {
  id?: string;
  value: string[];
  onChange: (next: string[]) => void;
  suggestions?: readonly string[];
  max?: number;
  placeholder?: string;
  invalid?: boolean;
}

export function TagInput({ id, value, onChange, suggestions = [], max = 30, placeholder, invalid }: Props) {
  const [draft, setDraft] = useState('');
  const atMax = value.length >= max;
  const has = (t: string) => value.some((v) => v.toLowerCase() === t.toLowerCase());

  const add = (raw: string) => {
    const tag = raw.trim().replace(/,+$/, '').slice(0, 40);
    setDraft('');
    if (!tag || has(tag) || atMax) return;
    onChange([...value, tag]);
  };

  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault(); // Enter must not submit the surrounding form
      add(draft);
    } else if (e.key === 'Backspace' && !draft && value.length) {
      onChange(value.slice(0, -1));
    }
  };

  const shown = suggestions
    .filter((s) => !has(s) && s.toLowerCase().includes(draft.trim().toLowerCase()))
    .slice(0, 10);

  return (
    <div>
      <div
        className={cn(
          'flex min-h-10 flex-wrap items-center gap-1.5 rounded-md border bg-canvas px-2 py-1.5 focus-within:border-primary',
          invalid ? 'border-danger' : 'border-line',
        )}
      >
        {value.map((tag) => (
          <span key={tag} className="inline-flex items-center gap-1 rounded-sm bg-elevated px-2 py-0.5 font-mono text-xs">
            {tag}
            <button
              type="button"
              onClick={() => onChange(value.filter((v) => v !== tag))}
              aria-label={`Remove ${tag}`}
              className="text-muted hover:text-fg"
            >
              <X className="size-3" aria-hidden />
            </button>
          </span>
        ))}
        <input
          id={id}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={onKeyDown}
          onBlur={() => add(draft)}
          disabled={atMax}
          placeholder={value.length ? '' : placeholder}
          className="min-w-32 flex-1 bg-transparent px-1 py-0.5 text-sm outline-none placeholder:text-muted/70"
        />
      </div>
      <div className="mt-1.5 flex items-center justify-between text-xs text-muted">
        <span>Press Enter or comma to add</span>
        <span>
          {value.length}/{max}
        </span>
      </div>
      {shown.length > 0 && !atMax && (
        <div className="mt-2 flex flex-wrap gap-1.5">
          {shown.map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => add(s)}
              className="rounded-sm border border-line px-2 py-0.5 font-mono text-xs text-muted transition-colors hover:border-primary/60 hover:text-fg"
            >
              + {s}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}