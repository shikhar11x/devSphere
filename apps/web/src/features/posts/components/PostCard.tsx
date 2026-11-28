import { Bookmark, ExternalLink, Link2, MessageSquare } from 'lucide-react';
import { Link } from 'react-router-dom';
import { toast } from 'sonner';
import type { PostView } from '@devsphere/shared';
import { Avatar } from '@/components/ui/Avatar';
import { cn, timeAgo } from '@/lib/utils';
import { useBookmark, useVotePost } from '../hooks';
import { POST_TYPE_LABELS } from '../labels';
import { VoteButtons } from './VoteButtons';

const hostOf = (url: string) => {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return url;
  }
};

export function PostCard({ post, detail = false }: { post: PostView; detail?: boolean }) {
  const vote = useVotePost();
  const bookmark = useBookmark();
  const Heading = detail ? 'h1' : 'h2';

  const share = async () => {
    try {
      await navigator.clipboard.writeText(`${window.location.origin}/app/post/${post.id}`);
      toast.success('Link copied');
    } catch {
      toast.error('Could not copy the link');
    }
  };

  const iconBtn = 'inline-flex h-8 items-center gap-1.5 rounded-md px-2 text-xs text-muted transition-colors hover:bg-elevated hover:text-fg';

  return (
    <article className="rounded-lg border border-line bg-surface p-4 sm:p-5">
      <header className="flex items-center gap-2.5 text-xs text-muted">
        <Avatar name={post.author?.displayName ?? '?'} src={post.author?.avatarUrl} className="size-7 text-[11px]" />
        {post.author ? (
          <Link to={`/@${post.author.username}`} className="font-medium text-fg hover:underline">
            {post.author.displayName}
          </Link>
        ) : (
          <span>Unknown developer</span>
        )}
        <span aria-hidden>·</span>
        <time dateTime={post.createdAt}>{timeAgo(post.createdAt)}</time>
        {post.editedAt && <span>(edited)</span>}
        {post.community && (
          <>
            <span aria-hidden>·</span>
            <Link to={`/app/communities/${post.community.slug}`} className="hover:text-fg">
              in {post.community.name}
            </Link>
          </>
        )}
        <span className="ml-auto rounded-sm border border-line px-1.5 py-0.5 font-mono text-[11px]">{POST_TYPE_LABELS[post.type]}</span>
      </header>

      <Heading className={cn('mt-3 font-semibold tracking-tight', detail ? 'text-xl' : 'text-base')}>
        {detail ? post.title : <Link to={`/app/post/${post.id}`} className="hover:text-primary">{post.title}</Link>}
      </Heading>

      {post.body && (
        <p className={cn('mt-2 whitespace-pre-wrap break-words text-sm leading-relaxed text-muted', !detail && 'line-clamp-4')}>
          {post.body}
        </p>
      )}
      {!detail && post.bodyTruncated && (
        <Link to={`/app/post/${post.id}`} className="mt-1 inline-block text-xs text-primary hover:underline">
          Read more
        </Link>
      )}

      {post.repoUrl && (
        <a
          href={post.repoUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-3 inline-flex items-center gap-1.5 rounded-md border border-line bg-canvas px-2.5 py-1.5 font-mono text-xs text-primary hover:border-primary/50"
        >
          {hostOf(post.repoUrl)} <ExternalLink className="size-3" aria-hidden />
        </a>
      )}

      {post.tags.length > 0 && (
        <ul className="mt-3 flex flex-wrap gap-1.5">
          {post.tags.map((t) => (
            <li key={t} className="rounded-sm bg-elevated px-2 py-0.5 font-mono text-[11px] text-muted">
              #{t}
            </li>
          ))}
        </ul>
      )}

      <footer className="mt-3 flex flex-wrap items-center gap-1 border-t border-line pt-3">
        <VoteButtons
          label="Vote on this post"
          score={post.score}
          vote={post.viewer.vote}
          disabled={post.viewer.isAuthor}
          disabledReason="You can't vote on your own post"
          onVote={(value) => vote.mutate({ id: post.id, value })}
        />
        {detail ? (
          <span className={iconBtn}>
            <MessageSquare className="size-4" aria-hidden /> {post.commentCount}
            <span className="sr-only"> comments</span>
          </span>
        ) : (
          <Link to={`/app/post/${post.id}`} className={iconBtn}>
            <MessageSquare className="size-4" aria-hidden /> {post.commentCount}
            <span className="sr-only"> comments</span>
          </Link>
        )}
        <button
          type="button"
          aria-pressed={post.viewer.bookmarked}
          onClick={() => bookmark.mutate({ id: post.id, on: !post.viewer.bookmarked })}
          className={cn(iconBtn, post.viewer.bookmarked && 'text-primary')}
        >
          <Bookmark className={cn('size-4', post.viewer.bookmarked && 'fill-current')} aria-hidden />
          {post.viewer.bookmarked ? 'Saved' : 'Save'}
        </button>
        <button type="button" onClick={share} className={iconBtn}>
          <Link2 className="size-4" aria-hidden /> Copy link
        </button>
      </footer>
    </article>
  );
}