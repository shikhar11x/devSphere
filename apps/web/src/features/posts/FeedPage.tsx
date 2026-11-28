import { PenSquare } from 'lucide-react';
import { Link, useSearchParams } from 'react-router-dom';
import { FEED_TABS, type FeedTab } from '@devsphere/shared';
import { buttonClass } from '@/components/ui/Button';
import { cn } from '@/lib/utils';
import { PostFeedList } from './components/PostFeedList';
import { useFeed } from './hooks';
import { TAB_LABELS } from './labels';

function Empty({ tab }: { tab: FeedTab }) {
  const following = tab === 'following';
  return (
    <div className="rounded-lg border border-line bg-surface p-10 text-center">
      <h2 className="text-base font-semibold">{following ? 'Nothing from people you follow yet' : 'No posts here yet'}</h2>
      <p className="mt-1 text-sm text-muted">
        {following
          ? 'Follow developers to see their posts here, or share something of your own.'
          : 'Be the first to share something with the community.'}
      </p>
      <Link to="/app/new" className={buttonClass('primary', 'md', 'mt-5')}>
        <PenSquare className="size-4" aria-hidden /> Create a post
      </Link>
    </div>
  );
}

export default function FeedPage() {
  const [params, setParams] = useSearchParams();
  const raw = params.get('tab');
  const tab: FeedTab = (FEED_TABS as readonly string[]).includes(raw ?? '') ? (raw as FeedTab) : 'for-you';
  const query = useFeed(tab);

  return (
    <div className="mx-auto max-w-2xl">
      <div role="tablist" aria-label="Feed" className="-mx-4 mb-4 flex gap-1 overflow-x-auto border-b border-line px-4">
        {FEED_TABS.map((t) => (
          <button
            key={t}
            role="tab"
            type="button"
            aria-selected={tab === t}
            onClick={() => setParams({ tab: t }, { replace: true })}
            className={cn(
              '-mb-px shrink-0 border-b-2 px-3 py-2.5 text-sm transition-colors',
              tab === t ? 'border-primary text-fg' : 'border-transparent text-muted hover:text-fg',
            )}
          >
            {TAB_LABELS[t]}
          </button>
        ))}
      </div>
      {tab === 'for-you' && (
        <p className="mb-3 text-xs text-muted">Posts from people you follow, communities you joined, and posts tagged with your skills and interests. This is a simple rule, not machine learning.</p>
      )}
      <PostFeedList query={query} empty={<Empty tab={tab} />} />
    </div>
  );
}