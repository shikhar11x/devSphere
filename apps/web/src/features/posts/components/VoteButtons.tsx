import { ArrowBigDown, ArrowBigUp } from 'lucide-react';
import { cn } from '@/lib/utils';

interface Props {
  score: number;
  vote: number;
  onVote: (value: 1 | -1 | 0) => void;
  disabled?: boolean;
  disabledReason?: string;
  label: string;
}

export function VoteButtons({ score, vote, onVote, disabled, disabledReason, label }: Props) {
  const btn = (active: boolean, tone: string) =>
    cn(
      'grid size-8 place-items-center rounded-md transition-colors disabled:cursor-not-allowed disabled:opacity-40',
      active ? tone : 'text-muted hover:bg-elevated hover:text-fg',
    );
  return (
    <div role="group" aria-label={label} title={disabled ? disabledReason : undefined} className="inline-flex items-center gap-0.5">
      <button type="button" aria-label="Upvote" aria-pressed={vote === 1} disabled={disabled} onClick={() => onVote(vote === 1 ? 0 : 1)} className={btn(vote === 1, 'text-primary')}>
        <ArrowBigUp className={cn('size-5', vote === 1 && 'fill-current')} aria-hidden />
      </button>
      <span aria-live="polite" className="min-w-6 text-center font-mono text-xs tabular-nums">
        {score}
      </span>
      <button type="button" aria-label="Downvote" aria-pressed={vote === -1} disabled={disabled} onClick={() => onVote(vote === -1 ? 0 : -1)} className={btn(vote === -1, 'text-danger')}>
        <ArrowBigDown className={cn('size-5', vote === -1 && 'fill-current')} aria-hidden />
      </button>
    </div>
  );
}