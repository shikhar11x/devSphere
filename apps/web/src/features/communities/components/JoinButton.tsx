import type { CommunityView } from '@devsphere/shared';
import { Button } from '@/components/ui/Button';
import { useMembership } from '../hooks';

export function JoinButton({ community }: { community: CommunityView }) {
  const m = useMembership(community.slug);
  const role = community.viewer.role;
  if (role === 'owner') return <span className="rounded-sm border border-line px-2 py-1 text-xs text-muted">Owner</span>;
  return (
    <Button
      size="sm"
      variant={role ? 'secondary' : 'primary'}
      loading={m.isPending}
      title={role ? 'Click to leave this community' : undefined}
      onClick={() => m.mutate(!role)}
    >
      {role ? 'Joined' : 'Join'}
    </Button>
  );
}