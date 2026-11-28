import { Loader2, Plus, Search } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import type { CommunityView } from '@devsphere/shared';
import { Button, buttonClass } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { useDebounce } from '@/hooks/useDebounce';
import { useOnVisible } from '@/hooks/useOnVisible';
import { JoinButton } from './components/JoinButton';
import { useCommunities } from './hooks';

function CommunityCard({ c }: { c: CommunityView }) {
  return (
    <article className="flex flex-col rounded-lg border border-line bg-surface p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="truncate text-base font-semibold tracking-tight">
            <Link to={`/app/communities/${c.slug}`} className="hover:text-primary">
              {c.name}
            </Link>
          </h2>
          <p className="font-mono text-xs text-muted">c/{c.slug}</p>
        </div>
        <JoinButton community={c} />
      </div>
      <p className="mt-2 line-clamp-3 text-sm text-muted">{c.description}</p>
      <div className="mt-3 flex flex-wrap items-center gap-1.5">
        <span className="mr-1 text-xs text-muted">
          {c.memberCount.toLocaleString()} {c.memberCount === 1 ? 'member' : 'members'}
        </span>
        {c.tags.slice(0, 3).map((t) => (
          <span key={t} className="rounded-sm bg-elevated px-1.5 py-0.5 font-mono text-[11px] text-muted">
            #{t}
          </span>
        ))}
      </div>
    </article>
  );
}

export default function CommunitiesPage() {
  const [text, setText] = useState('');
  const q = useDebounce(text.trim(), 350);
  const query = useCommunities(q);
  const sentinel = useOnVisible(
    () => query.fetchNextPage(),
    !!query.hasNextPage && !query.isFetchingNextPage && !query.isFetchNextPageError,
  );
  const items = query.data?.pages.flatMap((p) => p.data) ?? [];

  return (
    <div className="mx-auto max-w-3xl">
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-xl font-semibold tracking-tight">Communities</h1>
        <Link to="/app/communities/new" className={buttonClass('secondary', 'sm')}>
          <Plus className="size-4" aria-hidden /> Create community
        </Link>
      </div>

      <div className="relative mt-4">
        <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted" aria-hidden />
        <Input aria-label="Search communities" placeholder="Search by name or topic" value={text} onChange={(e) => setText(e.target.value)} className="pl-9" />
      </div>

      <div className="mt-4">
        {query.isLoading && (
          <div className="grid gap-3 sm:grid-cols-2" role="status" aria-label="Loading communities">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="h-36 animate-pulse rounded-lg border border-line bg-surface" />
            ))}
          </div>
        )}

        {query.isError && !query.data && (
          <div className="rounded-lg border border-line bg-surface p-8 text-center">
            <p className="text-sm font-medium">Couldn't load communities</p>
            <p className="mt-1 text-sm text-muted">{query.error.message}</p>
            <Button variant="secondary" className="mt-4" onClick={() => query.refetch()}>
              Try again
            </Button>
          </div>
        )}

        {query.data && items.length === 0 && (
          <div className="rounded-lg border border-line bg-surface p-10 text-center">
            <p className="text-sm font-medium">{q ? `No communities match “${q}”` : 'No communities yet'}</p>
            <p className="mt-1 text-sm text-muted">{q ? 'Try a different search, or start one.' : 'Start the first one.'}</p>
            <Link to="/app/communities/new" className={buttonClass('primary', 'md', 'mt-4')}>
              Create a community
            </Link>
          </div>
        )}

        {items.length > 0 && (
          <div className="grid gap-3 sm:grid-cols-2">
            {items.map((c) => (
              <CommunityCard key={c.slug} c={c} />
            ))}
          </div>
        )}

        {query.hasNextPage && <div ref={sentinel} aria-hidden className="h-px" />}
        {query.isFetchingNextPage && (
          <div className="flex justify-center py-4" role="status" aria-label="Loading more">
            <Loader2 className="size-5 animate-spin text-primary" />
          </div>
        )}
        {query.isFetchNextPageError && (
          <div className="py-3 text-center">
            <Button variant="secondary" size="sm" onClick={() => query.fetchNextPage()}>
              Couldn't load more. Retry
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}