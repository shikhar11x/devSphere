import { PenSquare } from 'lucide-react';
import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import type { CommunityView } from '@devsphere/shared';
import { Avatar } from '@/components/ui/Avatar';
import { Button, buttonClass } from '@/components/ui/Button';
import { PostFeedList } from '@/features/posts/components/PostFeedList';
import { ApiError } from '@/lib/apiClient';
import { cn } from '@/lib/utils';
import { JoinButton } from './components/JoinButton';
import { useCommunity, useCommunityMembers, useCommunityPosts, useSetModerator } from './hooks';

type Tab = 'posts' | 'about' | 'members';
const TABS: { key: Tab; label: string }[] = [
  { key: 'posts', label: 'Posts' },
  { key: 'about', label: 'About' },
  { key: 'members', label: 'Members' },
];

function PostsTab({ community }: { community: CommunityView }) {
  const query = useCommunityPosts(community.slug);
  const joined = !!community.viewer.role;
  return (
    <PostFeedList
      query={query}
      empty={
        <div className="rounded-lg border border-line bg-surface p-10 text-center">
          <p className="text-sm font-medium">No posts in this community yet</p>
          <p className="mt-1 text-sm text-muted">{joined ? 'Start the first discussion.' : 'Join the community to start the first discussion.'}</p>
          {joined && (
            <Link to={`/app/new?community=${community.slug}`} className={buttonClass('primary', 'md', 'mt-4')}>
              Create a post
            </Link>
          )}
        </div>
      }
    />
  );
}

function AboutTab({ community }: { community: CommunityView }) {
  return (
    <div className="space-y-4">
      <section className="rounded-lg border border-line bg-surface p-5">
        <h2 className="text-sm font-semibold">About</h2>
        <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-muted">{community.description}</p>
        {community.tags.length > 0 && (
          <ul className="mt-3 flex flex-wrap gap-1.5">
            {community.tags.map((t) => (
              <li key={t} className="rounded-sm bg-elevated px-2 py-0.5 font-mono text-[11px] text-muted">
                #{t}
              </li>
            ))}
          </ul>
        )}
      </section>
      <section className="rounded-lg border border-line bg-surface p-5">
        <h2 className="text-sm font-semibold">Rules</h2>
        {community.rules.length ? (
          <ol className="mt-2 list-decimal space-y-1.5 pl-5 text-sm text-muted">
            {community.rules.map((r, i) => (
              <li key={i}>{r}</li>
            ))}
          </ol>
        ) : (
          <p className="mt-2 text-sm text-muted">No rules have been added yet.</p>
        )}
      </section>
    </div>
  );
}

function MembersTab({ community }: { community: CommunityView }) {
  const q = useCommunityMembers(community.slug);
  const setMod = useSetModerator(community.slug);
  const isOwner = community.viewer.role === 'owner';
  const members = q.data?.pages.flatMap((p) => p.data) ?? [];

  if (q.isLoading) return <div className="h-40 animate-pulse rounded-lg bg-surface" role="status" aria-label="Loading members" />;
  if (q.isError && !q.data) {
    return (
      <div className="rounded-lg border border-line bg-surface p-6 text-center text-sm text-muted">
        Couldn't load members.{' '}
        <button type="button" onClick={() => q.refetch()} className="text-primary hover:underline">
          Try again
        </button>
      </div>
    );
  }
  return (
    <div>
      <ul className="divide-y divide-line rounded-lg border border-line bg-surface">
        {members.map((m) => (
          <li key={m.username} className="flex items-center gap-3 p-3">
            <Avatar name={m.displayName} src={m.avatarUrl} className="size-9 text-xs" />
            <div className="min-w-0 flex-1">
              <Link to={`/@${m.username}`} className="block truncate text-sm font-medium hover:underline">
                {m.displayName}
              </Link>
              <p className="truncate font-mono text-xs text-muted">@{m.username}</p>
            </div>
            {m.role !== 'member' && (
              <span className="rounded-sm border border-primary/40 bg-primary/10 px-1.5 py-0.5 text-[11px] text-primary">{m.role}</span>
            )}
            {isOwner && m.role !== 'owner' && (
              <Button
                size="sm"
                variant="ghost"
                loading={setMod.isPending && setMod.variables?.username === m.username}
                onClick={() => setMod.mutate({ username: m.username, on: m.role !== 'moderator' })}
              >
                {m.role === 'moderator' ? 'Remove moderator' : 'Make moderator'}
              </Button>
            )}
          </li>
        ))}
      </ul>
      {q.hasNextPage && (
        <div className="mt-3 text-center">
          <Button variant="secondary" size="sm" loading={q.isFetchingNextPage} onClick={() => q.fetchNextPage()}>
            Load more
          </Button>
        </div>
      )}
    </div>
  );
}

export default function CommunityPage() {
  const { slug = '' } = useParams();
  const q = useCommunity(slug.toLowerCase());
  const [tab, setTab] = useState<Tab>('posts');

  if (q.isLoading) return <div className="mx-auto h-40 max-w-3xl animate-pulse rounded-lg bg-surface" role="status" aria-label="Loading community" />;

  if (q.isError || !q.data) {
    const missing = q.error instanceof ApiError && (q.error.status === 404 || q.error.status === 400);
    return (
      <div className="mx-auto max-w-3xl rounded-lg border border-line bg-surface p-10 text-center">
        <h1 className="text-lg font-semibold">{missing ? 'Community not found' : "Couldn't load this community"}</h1>
        {missing ? (
          <Link to="/app/communities" className="mt-4 inline-block text-sm text-primary hover:underline">
            Browse communities
          </Link>
        ) : (
          <Button variant="secondary" className="mt-4" onClick={() => q.refetch()}>
            Try again
          </Button>
        )}
      </div>
    );
  }

  const c = q.data;
  return (
    <div className="mx-auto max-w-3xl">
      <section className="rounded-lg border border-line bg-surface p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <h1 className="text-xl font-semibold tracking-tight">{c.name}</h1>
            <p className="font-mono text-xs text-muted">
              c/{c.slug} · {c.memberCount.toLocaleString()} {c.memberCount === 1 ? 'member' : 'members'}
            </p>
          </div>
          <div className="flex items-center gap-2">
            {c.viewer.role && (
              <Link to={`/app/new?community=${c.slug}`} className={buttonClass('secondary', 'sm')}>
                <PenSquare className="size-3.5" aria-hidden /> New post
              </Link>
            )}
            <JoinButton community={c} />
          </div>
        </div>
        <p className="mt-3 line-clamp-2 text-sm text-muted">{c.description}</p>
      </section>

      <div role="tablist" aria-label="Community sections" className="mb-4 mt-4 flex gap-1 border-b border-line">
        {TABS.map((t) => (
          <button
            key={t.key}
            role="tab"
            type="button"
            aria-selected={tab === t.key}
            onClick={() => setTab(t.key)}
            className={cn(
              '-mb-px border-b-2 px-3 py-2.5 text-sm transition-colors',
              tab === t.key ? 'border-primary text-fg' : 'border-transparent text-muted hover:text-fg',
            )}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'posts' && <PostsTab community={c} />}
      {tab === 'about' && <AboutTab community={c} />}
      {tab === 'members' && <MembersTab community={c} />}
    </div>
  );
}