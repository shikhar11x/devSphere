import { useState } from 'react';
import { Link } from 'react-router-dom';
import { toast } from 'sonner';
import type { CommentView } from '@devsphere/shared';
import { Avatar } from '@/components/ui/Avatar';
import { Button } from '@/components/ui/Button';
import { Textarea } from '@/components/ui/Textarea';
import { cn, errMsg, timeAgo } from '@/lib/utils';
import { useComments, useCreateComment, useDeleteComment, useVoteComment } from '../hooks';
import { ReportButton } from './ReportButton';
import { VoteButtons } from './VoteButtons';

function CommentForm({
  onSubmit, onCancel, placeholder, submitLabel,
}: {
  onSubmit: (body: string) => Promise<unknown>;
  onCancel?: () => void;
  placeholder: string;
  submitLabel: string;
}) {
  const [text, setText] = useState('');
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async () => {
    if (!text.trim()) return;
    setPending(true);
    setError(null);
    try {
      await onSubmit(text.trim());
      setText('');
    } catch (e) {
      setError(errMsg(e));
    } finally {
      setPending(false);
    }
  };

  return (
    <div className="space-y-2">
      <Textarea aria-label={placeholder} value={text} onChange={(e) => setText(e.target.value)} maxLength={3000} placeholder={placeholder} className="min-h-20" />
      {error && (
        <p role="alert" className="text-xs text-danger">
          {error}
        </p>
      )}
      <div className="flex justify-end gap-2">
        {onCancel && (
          <Button size="sm" variant="ghost" onClick={onCancel}>
            Cancel
          </Button>
        )}
        <Button size="sm" onClick={submit} loading={pending} disabled={!text.trim()}>
          {submitLabel}
        </Button>
      </div>
    </div>
  );
}

function CommentItem({ c, postId }: { c: CommentView; postId: string }) {
  const [replying, setReplying] = useState(false);
  const create = useCreateComment(postId);
  const del = useDeleteComment(postId);
  const vote = useVoteComment(postId);

  return (
    <li style={{ marginLeft: c.depth * 16 }} className={cn(c.depth > 0 && 'border-l border-line pl-3')}>
      {c.deleted ? (
        <p className="py-2 text-sm italic text-muted">[deleted]</p>
      ) : (
        <div className="py-2">
          <div className="flex items-center gap-2 text-xs text-muted">
            <Avatar name={c.author?.displayName ?? '?'} src={c.author?.avatarUrl} className="size-6 text-[10px]" />
            {c.author && (
              <Link to={`/@${c.author.username}`} className="font-medium text-fg hover:underline">
                {c.author.displayName}
              </Link>
            )}
            <span aria-hidden>·</span>
            <time dateTime={c.createdAt}>{timeAgo(c.createdAt)}</time>
            {c.editedAt && <span>(edited)</span>}
          </div>
          <p className="mt-1.5 whitespace-pre-wrap break-words text-sm leading-relaxed">{c.body}</p>
          <div className="mt-1 flex flex-wrap items-center gap-3 text-xs">
            <VoteButtons
              label="Vote on this comment"
              score={c.score}
              vote={c.viewer.vote}
              disabled={c.viewer.isAuthor}
              disabledReason="You can't vote on your own comment"
              onVote={(value) => vote.mutate({ id: c.id, value })}
            />
            <button type="button" onClick={() => setReplying((r) => !r)} className="text-muted hover:text-fg">
              Reply
            </button>
            {c.viewer.isAuthor ? (
              <button
                type="button"
                disabled={del.isPending}
                onClick={() => window.confirm('Delete this comment?') && del.mutate(c.id, { onError: (e) => toast.error(errMsg(e)) })}
                className="text-muted hover:text-danger"
              >
                Delete
              </button>
            ) : (
              <ReportButton kind="comments" id={c.id} />
            )}
          </div>
          {replying && (
            <div className="mt-2">
              <CommentForm
                placeholder={`Reply to ${c.author?.displayName ?? 'this comment'}`}
                submitLabel="Reply"
                onCancel={() => setReplying(false)}
                onSubmit={async (body) => {
                  await create.mutateAsync({ body, parentId: c.id });
                  setReplying(false);
                }}
              />
            </div>
          )}
        </div>
      )}
    </li>
  );
}

export function CommentSection({ postId, count }: { postId: string; count: number }) {
  const q = useComments(postId);
  const create = useCreateComment(postId);
  const comments = q.data?.pages.flatMap((p) => p.data) ?? [];

  return (
    <section id="comments" aria-labelledby="comments-heading" className="mt-6">
      <h2 id="comments-heading" className="text-sm font-semibold">
        Comments ({count})
      </h2>
      <div className="mt-3">
        <CommentForm
          placeholder="Add a comment"
          submitLabel="Comment"
          onSubmit={(body) => create.mutateAsync({ body })}
        />
      </div>

      <div className="mt-4">
        {q.isLoading && <div className="h-24 animate-pulse rounded-lg bg-surface" role="status" aria-label="Loading comments" />}
        {q.isError && !q.data && (
          <div className="rounded-lg border border-line bg-surface p-4 text-center text-sm text-muted">
            Couldn't load comments.{' '}
            <button type="button" onClick={() => q.refetch()} className="text-primary hover:underline">
              Try again
            </button>
          </div>
        )}
        {q.data && comments.length === 0 && <p className="py-6 text-center text-sm text-muted">No comments yet. Start the conversation.</p>}
        {comments.length > 0 && (
          <ul className="divide-y divide-line/60">
            {comments.map((c) => (
              <CommentItem key={c.id} c={c} postId={postId} />
            ))}
          </ul>
        )}
        {q.hasNextPage && (
          <div className="mt-3 text-center">
            <Button variant="secondary" size="sm" loading={q.isFetchingNextPage} onClick={() => q.fetchNextPage()}>
              Load more comments
            </Button>
          </div>
        )}
      </div>
    </section>
  );
}