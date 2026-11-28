import { Lock } from 'lucide-react';

interface Props {
  title: string;
  phase: string;
  description: string;
}

/** An honest placeholder: this feature isn't built yet. */
export function ComingSoon({ title, phase, description }: Props) {
  return (
    <div className="mx-auto max-w-md py-16 text-center">
      <div className="mx-auto grid size-11 place-items-center rounded-md border border-line bg-surface text-muted">
        <Lock className="size-5" aria-hidden />
      </div>
      <h1 className="mt-5 text-xl font-semibold tracking-tight">{title}</h1>
      <p className="mt-1 font-mono text-xs uppercase tracking-widest text-primary">{phase}</p>
      <p className="mt-3 text-sm leading-relaxed text-muted">{description}</p>
      <p className="mt-4 text-xs text-muted">This feature isn't built yet.</p>
    </div>
  );
}