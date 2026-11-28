import type { CursorQuery } from '@devsphere/shared';
import { AppError, notFound } from '../../lib/errors';
import { Profile } from '../auth/auth.models';
import { notify } from '../notifications/notifications.service';
import { Follow } from './follows.model';

async function targetByUsername(username: string) {
  const target = await Profile.findOne({ username: username.toLowerCase() });
  if (!target) throw notFound('Developer not found');
  return target;
}

export async function follow(meId: string, username: string) {
  const target = await targetByUsername(username);
  if (String(target.userId) === meId) {
    throw new AppError(400, 'CANNOT_FOLLOW_SELF', 'You cannot follow yourself');
  }
  try {
    await Follow.create({ followerId: meId, followeeId: target.userId });
  } catch (e: any) {
    if (e?.code === 11000) return { following: true, followers: target.counts?.followers ?? 0 }; // idempotent
    throw e;
  }
  await notify({ userId: target.userId, actorId: meId, type: 'follow' });
  // Counters change only when a follow was actually created
  const [, updated] = await Promise.all([
    Profile.updateOne({ userId: meId }, { $inc: { 'counts.following': 1 } }),
    Profile.findOneAndUpdate({ _id: target._id }, { $inc: { 'counts.followers': 1 } }, { new: true }),
  ]);
  return { following: true, followers: updated?.counts?.followers ?? 0 };
}

export async function unfollow(meId: string, username: string) {
  const target = await targetByUsername(username);
  const { deletedCount } = await Follow.deleteOne({ followerId: meId, followeeId: target.userId });
  if (deletedCount === 0) return { following: false, followers: target.counts?.followers ?? 0 };
  const [, updated] = await Promise.all([
    Profile.updateOne({ userId: meId }, { $inc: { 'counts.following': -1 } }),
    Profile.findOneAndUpdate({ _id: target._id }, { $inc: { 'counts.followers': -1 } }, { new: true }),
  ]);
  return { following: false, followers: Math.max(0, updated?.counts?.followers ?? 0) };
}

export async function listEdges(
  kind: 'followers' | 'following',
  username: string,
  { cursor, limit }: CursorQuery,
  viewerId?: string,
) {
  const target = await targetByUsername(username);
  const filter: Record<string, unknown> =
    kind === 'followers' ? { followeeId: target.userId } : { followerId: target.userId };
  if (cursor) filter._id = { $lt: cursor };

  // Cursor pagination on _id (time-ordered). Fetch one extra row to know if more exist.
  const edges = await Follow.find(filter).sort({ _id: -1 }).limit(limit + 1).lean();
  const hasMore = edges.length > limit;
  const page = hasMore ? edges.slice(0, limit) : edges;
  const otherIds = page.map((e) => (kind === 'followers' ? e.followerId : e.followeeId));

  const profiles = await Profile.find({ userId: { $in: otherIds } }).lean();
  const byUserId = new Map(profiles.map((p) => [String(p.userId), p]));

  // One batched query for "do I follow these people?", never one query per row
  let mine = new Set<string>();
  if (viewerId && otherIds.length) {
    const rows = await Follow.find({ followerId: viewerId, followeeId: { $in: otherIds } })
      .select('followeeId')
      .lean();
    mine = new Set(rows.map((r) => String(r.followeeId)));
  }

  const items = otherIds
    .map((id) => byUserId.get(String(id)))
    .filter((p): p is NonNullable<typeof p> => !!p)
    .map((p) => ({
      username: p.username,
      displayName: p.displayName,
      avatarUrl: p.avatarUrl ?? null,
      headline: p.headline ?? '',
      isSelf: viewerId === String(p.userId),
      isFollowing: mine.has(String(p.userId)),
    }));

  return { items, nextCursor: hasMore ? String(page[page.length - 1]._id) : null, hasMore };
}