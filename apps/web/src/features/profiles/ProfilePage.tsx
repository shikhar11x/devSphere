import { ExternalLink, Lock, MapPin, Pencil } from 'lucide-react';
import type { ReactNode } from 'react';
import { Link, useParams } from 'react-router-dom';
import { toast } from 'sonner';
import { COLLABORATION_OPTIONS } from '@devsphere/shared';
import { Logo } from '@/components/brand/Logo';
import { FullPageSpinner } from '@/components/feedback/FullPageSpinner';
import { Avatar } from '@/components/ui/Avatar';
import { Button, buttonClass } from '@/components/ui/Button';
import { useMe } from '@/features/auth/hooks';
import { PostFeedList } from '@/features/posts/components/PostFeedList';
import { useUserPosts } from '@/features/posts/hooks';
import { AppShell } from '@/features/shell/AppShell';
import { ApiError } from '@/lib/apiClient';
import NotFoundPage from '@/pages/NotFoundPage';
import { useProfile, useToggleFollow } from './hooks';
import { EXPERIENCE_LABELS, LINK_LABELS, PROFILE_TYPE_LABELS } from './labels';

/** Route element for /:handle. Only "@username" handles are profiles. */
export function ProfileRoute() {
  const { handle = '' } = useParams();
  const { data: user, isLoading } = useMe();

  if (!handle.startsWith('@') || handle.length < 2) return <NotFoundPage />;
  if (isLoading) return <FullPageSpinner />;

  const page = <ProfilePage username={handle.slice(1).toLowerCase()} />;
  if (user) return <AppShell>{page}</AppShell>;
  return <PublicFrame>{page}</PublicFrame>;
}

function PublicFrame({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-dvh">
      <header className="mx-auto flex h-16 max-w-3xl items-center justify-between px-4">
        <Link to="/" aria-label="DevSphere home">
          <Logo />
        </Link>
        <div className="flex items-center gap-2">
          <Link to="/login" className={buttonClass('ghost', 'sm')}>
            Sign in
          </Link>
          <Link to="/register" className={buttonClass('primary', 'sm')}>
            Get started
          </Link>
        </div>
      </header>
      <main className="mx-auto max-w-3xl px-4 pb-16 pt-4">{children}</main>
    </div>
  );
}

function Card({ title, note, children }: { title: string; note?: string; children: ReactNode }) {
  return (
    <section className="rounded-lg border border-line bg-surface p-5">
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="text-sm font-semibold">{title}</h2>
        {note && <span className="text-xs text-muted">{note}</span>}
      </div>
      <div className="mt-3">{children}</div>
    </section>
  );
}

function Pending({ title, phase }: { title: string; phase: string }) {
  return (
    <div className="rounded-lg border border-dashed border-line p-4">
      <p className="flex items-center gap-2 text-sm text-muted">
        <Lock className="size-3.5" aria-hidden /> {title}
      </p>
      <p className="mt-1 font-mono text-[11px] uppercase tracking-widest text-muted/70">{phase} · not built yet</p>
    </div>
  );
}

function ProfileSkeleton() {
  return (
    <div className="animate-pulse space-y-4" role="status" aria-label="Loading profile">
      <div className="h-40 rounded-lg bg-surface" />
      <div className="h-24 rounded-lg bg-surface" />
      <div className="h-24 rounded-lg bg-surface" />
    </div>
  );
}

export function ProfilePage({ username }: { username: string }) {
  const { data: me } = useMe();
  const q = useProfile(username);
  const toggle = useToggleFollow(username);
  const posts = useUserPosts(username, !!me);

  if (q.isLoading) return <ProfileSkeleton />;

  if (q.isError || !q.data) {
    const missing = q.error instanceof ApiError && q.error.status === 404;
    return (
      <div className="rounded-lg border border-line bg-surface p-10 text-center">
        <h1 className="text-lg font-semibold">{missing ? 'Developer not found' : "Couldn't load this profile"}</h1>
        <p className="mt-1 text-sm text-muted">
          {missing ? `Nobody is using @${username} yet.` : 'Check your connection and try again.'}
        </p>
        {!missing && (
          <Button variant="secondary" className="mt-4" onClick={() => q.refetch()}>
            Try again
          </Button>
        )}
      </div>
    );
  }

  const p = q.data;
  const openTo = COLLABORATION_OPTIONS.filter((o) => p.collaboration[o.key]);
  const links = Object.entries(p.links).filter(([, v]) => !!v) as [string, string][];
  const joined = new Date(p.createdAt).toLocaleDateString(undefined, { month: 'long', year: 'numeric' });

  const onToggleFollow = () =>
    toggle.mutate(!p.viewer.isFollowing, {
      onError: (e) => toast.error(e instanceof Error ? e.message : 'Could not update follow'),
    });

  return (
    <div className="space-y-4">
      <section className="rounded-lg border border-line bg-surface p-5 sm:p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
          <Avatar name={p.displayName} src={p.avatarUrl} className="size-20 text-2xl" />
          <div className="min-w-0 flex-1">
            <h1 className="text-2xl font-semibold tracking-tight">{p.displayName}</h1>
            <p className="font-mono text-sm text-muted">@{p.username}</p>
            {p.headline && <p className="mt-2 text-sm">{p.headline}</p>}
            <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted">
              {p.profileType && (
                <span>
                  {PROFILE_TYPE_LABELS[p.profileType]}
                  {p.experienceLevel && ` · ${EXPERIENCE_LABELS[p.experienceLevel]}`}
                </span>
              )}
              {p.location && (
                <span className="inline-flex items-center gap-1">
                  <MapPin className="size-3.5" aria-hidden /> {p.location}
                </span>
              )}
              <span>Joined {joined}</span>
            </div>
          </div>
          <div className="sm:shrink-0">
            {p.viewer.isSelf ? (
              <Link to="/app/profile/edit" className={buttonClass('secondary', 'sm')}>
                <Pencil className="size-3.5" aria-hidden /> Edit profile
              </Link>
            ) : me ? (
              <Button
                size="sm"
                variant={p.viewer.isFollowing ? 'secondary' : 'primary'}
                loading={toggle.isPending}
                onClick={onToggleFollow}
              >
                {p.viewer.isFollowing ? 'Following' : 'Follow'}
              </Button>
            ) : (
              <Link to="/login" className={buttonClass('primary', 'sm')}>
                Sign in to follow
              </Link>
            )}
          </div>
        </div>

        <dl className="mt-5 grid grid-cols-3 gap-3 border-t border-line pt-4 text-center sm:max-w-sm">
          {[
            ['Followers', p.counts.followers],
            ['Following', p.counts.following],
            ['Posts', p.counts.posts],
          ].map(([label, n]) => (
            <div key={label as string}>
              <dd className="text-lg font-semibold">{n}</dd>
              <dt className="text-xs text-muted">{label}</dt>
            </div>
          ))}
        </dl>
      </section>

      {p.bio && (
        <Card title="About">
          <p className="whitespace-pre-line text-sm leading-relaxed text-muted">{p.bio}</p>
        </Card>
      )}

      {p.skills.length > 0 && (
        <Card title="Skills" note="Self-declared, not verified">
          <ul className="flex flex-wrap gap-1.5">
            {p.skills.map((s) => (
              <li key={s.name} className="rounded-sm bg-elevated px-2 py-1 font-mono text-xs">
                {s.name}
              </li>
            ))}
          </ul>
        </Card>
      )}

      {p.interests.length > 0 && (
        <Card title="Interests">
          <ul className="flex flex-wrap gap-1.5">
            {p.interests.map((i) => (
              <li key={i} className="rounded-sm border border-line px-2 py-1 text-xs text-muted">
                {i}
              </li>
            ))}
          </ul>
        </Card>
      )}

      {openTo.length > 0 && (
        <Card title="Open to">
          <ul className="flex flex-wrap gap-1.5">
            {openTo.map((o) => (
              <li key={o.key} className="rounded-sm border border-primary/40 bg-primary/10 px-2 py-1 text-xs text-primary">
                {o.label}
              </li>
            ))}
          </ul>
        </Card>
      )}

      {links.length > 0 && (
        <Card title="Links">
          <ul className="space-y-1.5">
            {links.map(([k, url]) => (
              <li key={k}>
                <a
                  href={url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-sm text-primary hover:underline"
                >
                  {LINK_LABELS[k] ?? k} <ExternalLink className="size-3" aria-hidden />
                </a>
              </li>
            ))}
          </ul>
        </Card>
      )}

      <div className="grid gap-3 sm:grid-cols-3">
        <Pending title="Currently building" phase="Phase 2" />
        <Pending title="GitHub activity" phase="Phase 2" />
        <Pending title="Verified skills" phase="Phase 4" />
      </div>
      <section aria-labelledby="posts-heading">
        <h2 id="posts-heading" className="mb-3 text-sm font-semibold">
          Posts
        </h2>
        {me ? (
          <PostFeedList
            query={posts}
            empty={<p className="rounded-lg border border-line bg-surface p-6 text-center text-sm text-muted">No posts yet.</p>}
          />
        ) : (
          <p className="rounded-lg border border-line bg-surface p-6 text-center text-sm text-muted">
            <Link to="/login" className="text-primary hover:underline">Sign in</Link> to see posts.
          </p>
        )}
      </section>
    </div>
  );
}