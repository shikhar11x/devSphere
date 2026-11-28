import type { ApiSuccess, PostView } from '@devsphere/shared';
import type { InfiniteData, UseInfiniteQueryResult } from '@tanstack/react-query';
import { Loader2 } from 'lucide-react';
import type { ReactNode } from 'react';
import { Button } from '@/components/ui/Button';
import { useOnVisible } from '@/hooks/useOnVisible';
import { PostCard } from './PostCard';

interface Props {
  query: UseInfiniteQueryResult<InfiniteData<ApiSuccess<PostView[]>>, Error>;
  empty: ReactNode;
}

function Skeletons() {
  return (
    <div className="space-y-3" role="status" aria-label="Loading posts">
      {[0, 1, 2].map((i) => (
        <div key={i} className="h-40 animate-pulse rounded-lg border border-line bg-surface" />
      ))}
    </div>
  );
}

export function PostFeedList({ query, empty }: Props) {
  const { data, isLoading, isError, error, fetchNextPage, hasNextPage, isFetchingNextPage, isFetchNextPageError, refetch } = query;
  const sentinel = useOnVisible(() => fetchNextPage(), !!hasNextPage && !isFetchingNextPage && !isFetchNextPageError);

  if (isLoading) return <Skeletons />;
  if (isError && !data) {
    return (
      <div className="rounded-lg border border-line bg-surface p-8 text-center">
        <p className="text-sm font-medium">Couldn't load posts</p>
        <p className="mt-1 text-sm text-muted">{error.message}</p>
        <Button variant="secondary" className="mt-4" onClick={() => refetch()}>
          Try again
        </Button>
      </div>
    );
  }

  const posts = data?.pages.flatMap((p) => p.data) ?? [];
  if (!posts.length) return <>{empty}</>;

  return (
    <div className="space-y-3">
      {posts.map((p) => (
        <PostCard key={p.id} post={p} />
      ))}
      {hasNextPage && <div ref={sentinel} aria-hidden className="h-px" />}
      {isFetchingNextPage && (
        <div className="flex justify-center py-4" role="status" aria-label="Loading more">
          <Loader2 className="size-5 animate-spin text-primary" />
        </div>
      )}
      {isFetchNextPageError && (
        <div className="py-2 text-center">
          <Button variant="secondary" size="sm" onClick={() => fetchNextPage()}>
            Couldn't load more. Retry
          </Button>
        </div>
      )}
      {!hasNextPage && <p className="py-4 text-center text-xs text-muted">You're all caught up.</p>}
    </div>
  );
}