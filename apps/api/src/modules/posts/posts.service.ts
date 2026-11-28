import {
  PROJECT_POST_TYPES, slugTag, type CreatePostInput, type FeedQuery, type UpdatePostInput,
} from '@devsphere/shared';
import mongoose from 'mongoose';
import { AppError, forbidden, notFound } from '../../lib/errors';
import { hotScore } from '../../lib/hot';
import { decodeCursor, encodeCursor, sliceWithMore } from '../../lib/pagination';
import { Profile } from '../auth/auth.models';
import { Bookmark, Vote } from '../engagement/engagement.models';
import { Follow } from '../follows/follows.model';
import { Post } from './posts.model';

const PREVIEW_CHARS = 400;

export async function presentPosts(docs: any[], viewerId?: string, opts: { full?: boolean } = {}) {
  if (!docs.length) return [];
  const ids = docs.map((d) => d._id);
  const authorIds = [...new Set(docs.map((d) => String(d.authorId)))];

  // Three batched queries per page, never one query per post
  const [profiles, votes, bookmarks] = (await Promise.all([
    Profile.find({ userId: { $in: authorIds } }).select('userId username displayName avatarUrl headline').lean(),
    viewerId ? Vote.find({ userId: viewerId, targetType: 'post', targetId: { $in: ids } }).select('targetId value').lean() : [],
    viewerId ? Bookmark.find({ userId: viewerId, postId: { $in: ids } }).select('postId').lean() : [],
  ])) as [any[], any[], any[]];

  const authors = new Map(profiles.map((p) => [String(p.userId), p]));
  const voteBy = new Map(votes.map((v) => [String(v.targetId), v.value as number]));
  const saved = new Set(bookmarks.map((b) => String(b.postId)));

  return docs.map((d) => {
    const a = authors.get(String(d.authorId));
    const text: string = d.body ?? '';
    return {
      id: String(d._id),
      type: d.type,
      title: d.title,
      body: opts.full ? text : text.slice(0, PREVIEW_CHARS),
      bodyTruncated: !opts.full && text.length > PREVIEW_CHARS,
      tags: d.tags ?? [],
      repoUrl: d.repoUrl ?? null,
      author: a
        ? { username: a.username, displayName: a.displayName, avatarUrl: a.avatarUrl ?? null, headline: a.headline ?? '' }
        : null,
      score: d.score,
      commentCount: d.commentCount,
      createdAt: d.createdAt,
      editedAt: d.editedAt ?? null,
      viewer: {
        vote: voteBy.get(String(d._id)) ?? 0,
        bookmarked: saved.has(String(d._id)),
        isAuthor: viewerId === String(d.authorId),
      },
    };
  });
}

export async function createPost(userId: string, input: CreatePostInput) {
  const now = new Date();
  const post = await Post.create({
    authorId: userId,
    type: input.type,
    title: input.title,
    body: input.body,
    tags: input.tags,
    repoUrl: input.repoUrl || null,
    createdAt: now,
    hotScore: hotScore(0, now),
  });
  await Profile.updateOne({ userId }, { $inc: { 'counts.posts': 1 } });
  return (await presentPosts([post.toObject()], userId, { full: true }))[0];
}

export async function getPost(id: string, viewerId?: string) {
  const post = await Post.findOne({ _id: id, deletedAt: null }).lean();
  if (!post) throw notFound('Post not found');
  return (await presentPosts([post], viewerId, { full: true }))[0];
}

export async function updatePost(userId: string, id: string, input: UpdatePostInput) {
  const post = await Post.findOne({ _id: id, deletedAt: null });
  if (!post) throw notFound('Post not found');
  if (String(post.authorId) !== userId) throw forbidden('You can only edit your own posts');

  if (input.title !== undefined) post.title = input.title;
  if (input.body !== undefined) post.body = input.body;
  if (input.tags !== undefined) post.set('tags', input.tags);
  if (input.repoUrl !== undefined) post.repoUrl = input.repoUrl || null;
  post.editedAt = new Date();
  await post.save();
  return (await presentPosts([post.toObject()], userId, { full: true }))[0];
}

export async function deletePost(userId: string, role: string, id: string) {
  const post = await Post.findOne({ _id: id, deletedAt: null });
  if (!post) throw notFound('Post not found');
  if (String(post.authorId) !== userId && role !== 'admin') throw forbidden('You can only delete your own posts');

  post.deletedAt = new Date(); // soft delete: comments and reports stay intact for moderation
  await post.save();
  await Profile.updateOne({ userId: post.authorId }, { $inc: { 'counts.posts': -1 } });
  return { deleted: true };
}

/**
 * Feed tabs. "For You" is a transparent heuristic, not machine learning:
 * posts from people you follow (and yourself) plus posts tagged with your skills/interests.
 * If you have no follows and no skills yet, it falls back to everything, newest first.
 */
export async function getFeed(viewerId: string, { tab, cursor, limit }: FeedQuery) {
  const and: any[] = [{ deletedAt: null }];
  const cur = cursor ? decodeCursor(cursor) : null;
  if (cur && !mongoose.isValidObjectId(cur.id)) throw new AppError(400, 'INVALID_CURSOR', 'Invalid pagination cursor');

  let sort: any = { _id: -1 };
  if (tab === 'trending') {
    sort = { hotScore: -1, _id: -1 };
    if (cur) {
      if (typeof cur.v !== 'number') throw new AppError(400, 'INVALID_CURSOR', 'Invalid pagination cursor');
      and.push({ $or: [{ hotScore: { $lt: cur.v } }, { hotScore: cur.v, _id: { $lt: cur.id } }] });
    }
  } else if (cur) {
    and.push({ _id: { $lt: cur.id } });
  }

  if (tab === 'projects') and.push({ type: { $in: PROJECT_POST_TYPES } });
  if (tab === 'questions') and.push({ type: 'question' });

  if (tab === 'following' || tab === 'for-you') {
    // Capped at 2000 followed accounts per query
    const edges = await Follow.find({ followerId: viewerId }).select('followeeId').limit(2000).lean();
    const authors = [...edges.map((e) => e.followeeId), new mongoose.Types.ObjectId(viewerId)];

    if (tab === 'following') {
      and.push({ authorId: { $in: authors } });
    } else {
      const profile = await Profile.findOne({ userId: viewerId }).select('skills interests').lean();
      const tags = [
        ...new Set([...(profile?.skills ?? []).map((s: any) => s.name), ...(profile?.interests ?? [])].map(slugTag).filter(Boolean)),
      ];
      if (edges.length || tags.length) {
        const clauses: any[] = [{ authorId: { $in: authors } }];
        if (tags.length) clauses.push({ tags: { $in: tags } });
        and.push({ $or: clauses });
      }
    }
  }

  const rows = await Post.find({ $and: and }).sort(sort).limit(limit + 1).lean();
  const { page, hasMore } = sliceWithMore(rows, limit);
  const last: any = page[page.length - 1];
  return {
    items: await presentPosts(page, viewerId),
    nextCursor: hasMore ? encodeCursor({ id: String(last._id), v: last.hotScore }) : null,
    hasMore,
  };
}