import { MAX_COMMENT_DEPTH, type CommentsQuery, type CreateCommentInput } from '@devsphere/shared';
import { Types } from 'mongoose';
import { forbidden, notFound } from '../../lib/errors';
import { sliceWithMore } from '../../lib/pagination';
import { Profile } from '../auth/auth.models';
import { Vote } from '../engagement/engagement.models';
import { Post } from '../posts/posts.model';
import { Comment } from './comments.model';
import { notify } from '../notifications/notifications.service';

async function presentComments(docs: any[], viewerId?: string) {
  if (!docs.length) return [];
  const ids = docs.map((d) => d._id);
  const authorIds = [...new Set(docs.filter((d) => !d.deletedAt).map((d) => String(d.authorId)))];

  const [profiles, votes] = (await Promise.all([
    Profile.find({ userId: { $in: authorIds } }).select('userId username displayName avatarUrl').lean(),
    viewerId ? Vote.find({ userId: viewerId, targetType: 'comment', targetId: { $in: ids } }).select('targetId value').lean() : [],
  ])) as [any[], any[]];
  const authors = new Map(profiles.map((p) => [String(p.userId), p]));
  const voteBy = new Map(votes.map((v) => [String(v.targetId), v.value as number]));

  return docs.map((d) => {
    const deleted = !!d.deletedAt;
    const a = deleted ? null : authors.get(String(d.authorId));
    return {
      id: String(d._id),
      postId: String(d.postId),
      parentId: d.parentId ? String(d.parentId) : null,
      depth: d.depth,
      // Deleted comments stay as placeholders so replies keep their context
      body: deleted ? '' : d.body,
      deleted,
      author: a ? { username: a.username, displayName: a.displayName, avatarUrl: a.avatarUrl ?? null } : null,
      score: d.score,
      createdAt: d.createdAt,
      editedAt: d.editedAt ?? null,
      viewer: { vote: voteBy.get(String(d._id)) ?? 0, isAuthor: !deleted && viewerId === String(d.authorId) },
    };
  });
}

async function livePost(postId: string) {
  const post = await Post.findOne({ _id: postId, deletedAt: null }).select('authorId').lean();
  if (!post) throw notFound('Post not found');
  return post;
}

export async function createComment(userId: string, postId: string, input: CreateCommentInput) {
  const post = await livePost(postId);
  const _id = new Types.ObjectId();
  let path = String(_id);
  let depth = 0;
  let parentId: Types.ObjectId | null = null;
  let repliedTo: unknown = null;

  if (input.parentId) {
    const parent = await Comment.findOne({ _id: input.parentId, postId, deletedAt: null }).lean();
    if (!parent) throw notFound('The comment you are replying to no longer exists');
    repliedTo = parent.authorId;
    if (parent.depth < MAX_COMMENT_DEPTH - 1) {
      path = `${parent.path}.${_id}`;
      depth = parent.depth + 1;
      parentId = parent._id;
    } else {
      // Too deep: flatten into a sibling of the parent so threads stay readable
      const segments = parent.path.split('.');
      segments.pop();
      path = `${segments.join('.')}.${_id}`;
      depth = MAX_COMMENT_DEPTH - 1;
      parentId = parent.parentId ?? null;
    }
  }

  const comment = await Comment.create({ _id, postId, authorId: userId, parentId, path, depth, body: input.body });
  await Post.updateOne({ _id: postId }, { $inc: { commentCount: 1 } });

  // Tell the person replied to, and the post author (unless they are the same person)
  if (repliedTo) await notify({ userId: repliedTo, actorId: userId, type: 'reply_to_comment', postId, commentId: _id });
  if (!repliedTo || String(repliedTo) !== String(post.authorId)) {
    await notify({ userId: post.authorId, actorId: userId, type: 'comment_on_post', postId, commentId: _id });
  }
  return (await presentComments([comment.toObject()], userId))[0];
}

export async function listComments(postId: string, { cursor, limit }: CommentsQuery, viewerId?: string) {
  await livePost(postId);
  const filter: Record<string, unknown> = { postId };
  if (cursor) filter.path = { $gt: cursor };
  const rows = await Comment.find(filter).sort({ path: 1 }).limit(limit + 1).lean();
  const { page, hasMore } = sliceWithMore(rows, limit);
  return {
    items: await presentComments(page, viewerId),
    nextCursor: hasMore ? page[page.length - 1].path : null,
    hasMore,
  };
}

export async function updateComment(userId: string, id: string, body: string) {
  const c = await Comment.findOne({ _id: id, deletedAt: null });
  if (!c) throw notFound('Comment not found');
  if (String(c.authorId) !== userId) throw forbidden('You can only edit your own comments');
  c.body = body;
  c.editedAt = new Date();
  await c.save();
  return (await presentComments([c.toObject()], userId))[0];
}

export async function deleteComment(userId: string, role: string, id: string) {
  const c = await Comment.findOne({ _id: id, deletedAt: null });
  if (!c) throw notFound('Comment not found');
  if (String(c.authorId) !== userId && role !== 'admin') throw forbidden('You can only delete your own comments');
  c.deletedAt = new Date();
  c.body = '';
  await c.save();
  return { deleted: true };
}