import type { ReportInput } from '@devsphere/shared';
import { AppError, notFound } from '../../lib/errors';
import { hotScore } from '../../lib/hot';
import { sliceWithMore } from '../../lib/pagination';
import { Comment } from '../comments/comments.model';
import { Post } from '../posts/posts.model';
import { presentPosts } from '../posts/posts.service';
import { Bookmark, Report, Vote } from './engagement.models';

type Kind = 'post' | 'comment';
const model = (kind: Kind): any => (kind === 'post' ? Post : Comment);

async function liveTarget(kind: Kind, id: string) {
  const t = await model(kind).findOne({ _id: id, deletedAt: null }).select('authorId createdAt score upvotes downvotes');
  if (!t) throw notFound(kind === 'post' ? 'Post not found' : 'Comment not found');
  return t;
}

export async function castVote(kind: Kind, userId: string, targetId: string, value: 1 | -1 | 0) {
  const target = await liveTarget(kind, targetId);
  if (String(target.authorId) === userId) {
    throw new AppError(400, 'CANNOT_VOTE_OWN', 'You cannot vote on your own content');
  }

  const key = { userId, targetType: kind, targetId };
  const apply = () =>
    value === 0
      ? Vote.findOneAndDelete(key)
      : Vote.findOneAndUpdate(key, { $set: { value } }, { upsert: true, new: false });

  // Returns the vote as it was BEFORE this change. Concurrent calls each see a distinct
  // previous state, so the counter deltas below always add up correctly.
  let prev;
  try {
    prev = await apply();
  } catch (e: any) {
    if (e?.code !== 11000) throw e; // two first-time votes raced on the unique index: retry once
    prev = await apply();
  }

  const before = (prev?.value ?? 0) as number;
  if (before === value) {
    return { value, score: target.score, upvotes: target.upvotes, downvotes: target.downvotes };
  }

  const updated = await model(kind).findByIdAndUpdate(
    targetId,
    {
      $inc: {
        score: value - before,
        upvotes: (value === 1 ? 1 : 0) - (before === 1 ? 1 : 0),
        downvotes: (value === -1 ? 1 : 0) - (before === -1 ? 1 : 0),
      },
    },
    { new: true },
  );
  if (kind === 'post' && updated) {
    await Post.updateOne({ _id: targetId }, { $set: { hotScore: hotScore(updated.score, updated.createdAt) } });
  }
  return { value, score: updated.score, upvotes: updated.upvotes, downvotes: updated.downvotes };
}

export async function addBookmark(userId: string, postId: string) {
  await liveTarget('post', postId);
  await Bookmark.updateOne({ userId, postId }, { $setOnInsert: { userId, postId } }, { upsert: true }); // idempotent
  return { bookmarked: true };
}

export async function removeBookmark(userId: string, postId: string) {
  await Bookmark.deleteOne({ userId, postId });
  return { bookmarked: false };
}

export async function listBookmarks(userId: string, { cursor, limit }: { cursor?: string; limit: number }) {
  const filter: Record<string, unknown> = { userId };
  if (cursor) filter._id = { $lt: cursor };
  const rows = await Bookmark.find(filter).sort({ _id: -1 }).limit(limit + 1).lean();
  const { page, hasMore } = sliceWithMore(rows, limit);

  const posts = await Post.find({ _id: { $in: page.map((b) => b.postId) }, deletedAt: null }).lean();
  const byId = new Map(posts.map((p) => [String(p._id), p]));
  const ordered = page.map((b) => byId.get(String(b.postId))).filter((p): p is NonNullable<typeof p> => !!p);

  return {
    items: await presentPosts(ordered, userId),
    nextCursor: hasMore ? String(page[page.length - 1]._id) : null,
    hasMore,
  };
}

export async function reportContent(kind: Kind, reporterId: string, targetId: string, input: ReportInput) {
  const target = await liveTarget(kind, targetId);
  if (String(target.authorId) === reporterId) {
    throw new AppError(400, 'CANNOT_REPORT_OWN', 'You cannot report your own content');
  }
  try {
    await Report.create({ reporterId, targetType: kind, targetId, reason: input.reason, details: input.details });
  } catch (e: any) {
    if (e?.code !== 11000) throw e; // already reported by this user: treat as success
  }
  return { reported: true };
}