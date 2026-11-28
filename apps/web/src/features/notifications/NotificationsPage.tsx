import { Link } from 'react-router-dom';
import type { NotificationView } from '@devsphere/shared';
import { Avatar } from '@/components/ui/Avatar';
import { Button } from '@/components/ui/Button';
import { cn, timeAgo } from '@/lib/utils';
import { useMarkRead, useNotifications } from './hooks';

function describe(n: NotificationView): { text: string; to: string | null } {
  const who = n.actor?.displayName ?? 'Someone';
  const title = n.post ? `“${n.post.title}”` : 'a post that has since been deleted';
  const postLink = n.post ? `/app/post/${n.post.id}` : null;
  switch (n.type) {
    case 'follow':
      return { text: `${who} started following you`, to: n.actor ? `/@${n.actor.username}` : null };
    case 'comment_on_post':
      return { text: `${who} commented on your post ${title}`, to: postLink };
    case 'reply_to_comment':
      return { text: `${who} replied to your comment on ${title}`, to: postLink };
  }
}

export default function NotificationsPage() {
  const q = useNotifications();
  const markRead = useMarkRead();
  const items = q.data?.pages.flatMap((p) => p.data) ?? [];
  const hasUnread = items.some((n) => !n.read);

  return (
    <div className="mx-auto max-w-2xl">
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-xl font-semibold tracking-tight">Notifications</h1>
        {hasUnread && (
          <Button size="sm" variant="secondary" loading={markRead.isPending} onClick={() => markRead.mutate(undefined)}>
            Mark all as read
          </Button>
        )}
      </div>
      <p className="mt-1 text-xs text-muted">Updates appear within about 30 seconds. Instant delivery comes with real-time messaging in Phase 3.</p>

      <div className="mt-4">
        {q.isLoading && <div className="h-40 animate-pulse rounded-lg bg-surface" role="status" aria-label="Loading notifications" />}
        {q.isError && !q.data && (
          <div className="rounded-lg border border-line bg-surface p-8 text-center">
            <p className="text-sm text-muted">Couldn't load notifications.</p>
            <Button variant="secondary" className="mt-4" onClick={() => q.refetch()}>
              Try again
            </Button>
          </div>
        )}
        {q.data && items.length === 0 && (
          <div className="rounded-lg border border-line bg-surface p-10 text-center">
            <p className="text-sm font-medium">You're all caught up</p>
            <p className="mt-1 text-sm text-muted">New followers, comments and replies will show up here.</p>
          </div>
        )}

        {items.length > 0 && (
          <ul className="divide-y divide-line overflow-hidden rounded-lg border border-line bg-surface">
            {items.map((n) => {
              const { text, to } = describe(n);
              const body = (
                <>
                  <Avatar name={n.actor?.displayName ?? '?'} src={n.actor?.avatarUrl} className="size-9 text-xs" />
                  <div className="min-w-0 flex-1">
                    <p className="text-sm">{text}</p>
                    <time dateTime={n.createdAt} className="text-xs text-muted">
                      {timeAgo(n.createdAt)}
                    </time>
                  </div>
                  {!n.read && <span className="size-2 shrink-0 rounded-full bg-primary" aria-label="Unread" />}
                </>
              );
              const cls = cn('flex items-center gap-3 p-3.5', !n.read && 'bg-primary/5', to && 'hover:bg-elevated');
              const onOpen = () => !n.read && markRead.mutate([n.id]);
              return (
                <li key={n.id}>
                  {to ? (
                    <Link to={to} onClick={onOpen} className={cls}>
                      {body}
                    </Link>
                  ) : (
                    <div className={cls}>{body}</div>
                  )}
                </li>
              );
            })}
          </ul>
        )}

        {q.hasNextPage && (
          <div className="mt-3 text-center">
            <Button variant="secondary" size="sm" loading={q.isFetchingNextPage} onClick={() => q.fetchNextPage()}>
              Load more
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}