import type { CursorQuery, NotificationType } from '@devsphere/shared';
import { logger } from '../../lib/logger';
import { sliceWithMore } from '../../lib/pagination';
import { Profile } from '../auth/auth.models';
import { Post } from '../posts/posts.model';
import { Notification } from './notifications.model';

interface NotifyInput {
  userId: unknown;
  actorId: unknown;
  type: NotificationType;
  postId?: unknown;
  commentId?: unknown;
}

/** Never throws: a failed notification must not break the action that caused it. */
export async function notify(n: NotifyInput) {
  if (String(n.userId) === String(n.actorId)) return; // no self-notifications
  try {
    if (n.type === 'follow' && (await Notification.exists({ userId: n.userId, actorId: n.actorId, type: 'follow' }))) {
      return; // follow/unfollow/follow again should not spam
    }
    await Notification.create({
      userId: n.userId, actorId: n.actorId, type: n.type, postId: n.postId ?? null, commentId: n.commentId ?? null,
    });
  } catch (err) {
    logger.warn({ err }, 'Failed to create notification');
  }
}

export async function listNotifications(userId: string, { cursor, limit }: CursorQuery) {
  const filter: Record<string, unknown> = { userId };
  if (cursor) filter._id = { $lt: cursor };
  const rows = await Notification.find(filter).sort({ _id: -1 }).limit(limit + 1).lean();
  const { page, hasMore } = sliceWithMore(rows, limit);

  const [actors, posts] = await Promise.all([
    Profile.find({ userId: { $in: page.map((n) => n.actorId) } }).select('userId username displayName avatarUrl').lean(),
    Post.find({ _id: { $in: page.map((n) => n.postId).filter(Boolean) }, deletedAt: null }).select('title').lean(),
  ]);
  const actorBy = new Map(actors.map((a) => [String(a.userId), a]));
  const postBy = new Map(posts.map((p) => [String(p._id), p]));

  return {
    items: page.map((n) => {
      const a = actorBy.get(String(n.actorId));
      const p = n.postId ? postBy.get(String(n.postId)) : null;
      return {
        id: String(n._id),
        type: n.type,
        actor: a ? { username: a.username, displayName: a.displayName, avatarUrl: a.avatarUrl ?? null } : null,
        post: p ? { id: String(p._id), title: p.title } : null,
        read: !!n.readAt,
        createdAt: n.createdAt,
      };
    }),
    nextCursor: hasMore ? String(page[page.length - 1]._id) : null,
    hasMore,
  };
}

export const unreadCount = (userId: string) => Notification.countDocuments({ userId, readAt: null });

export async function markRead(userId: string, ids?: string[]) {
  const filter: Record<string, unknown> = { userId, readAt: null };
  if (ids?.length) filter._id = { $in: ids };
  await Notification.updateMany(filter, { readAt: new Date() });
  return { count: await unreadCount(userId) };
}