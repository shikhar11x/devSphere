import {
  PROJECT_POST_TYPES, slugTag, type CreatePostInput, type FeedQuery, type UpdatePostInput,
} from '@devsphere/shared';
import mongoose from 'mongoose';
import { AppError, forbidden, notFound } from '../../lib/errors';
import { hotScore } from '../../lib/hot';
import { decodeCursor, encodeCursor, sliceWithMore } from '../../lib/pagination';
import { Profile } from '../auth/auth.models';
import { Community, CommunityMember } from '../communities/communities.models';
import { Bookmark, Vote } from '../engagement/engagement.models';
import { Follow } from '../follows/follows.model';
import { Post } from './posts.model';

const PREVIEW_CHARS = 400;

export async function presentPosts(docs: any[], viewerId?: string, opts: { full?: boolean } = {}) {
  if (!docs.length) return [];
  const ids = docs.map((d) => d._id);
  const authorIds = [...new Set(docs.map((d) => String(d.authorId)))];
  const communityIds = [...new Set(docs.filter((d) => d.communityId).map((d) => String(d.communityId)))];

  // Four batched queries per page, never one query per post
  const [profiles, votes, bookmarks, communities] = (await Promise.all([
    Profile.find({ userId: { $in: authorIds } }).select('userId username displayName avatarUrl headline').lean(),
    viewerId ? Vote.find({ userId: viewerId, targetType: 'post', targetId: { $in: ids } }).select('targetId value').lean() : [],
    viewerId ? Bookmark.find({ userId: viewerId, postId: { $in: ids } }).select('postId').lean() : [],
    communityIds.length ? Community.find({ _id: { $in: communityIds } }).select('slug name').lean() : [],
  ])) as [any[], any[], any[], any[]];

  const authors = new Map(profiles.map((p) => [String(p.userId), p]));
  const voteBy = new Map(votes.map((v) => [String(v.targetId), v.value as number]));
  const saved = new Set(bookmarks.map((b) => String(b.postId)));
  const communityBy = new Map(communities.map((c) => [String(c._id), c]));

  return docs.map((d) => {
    const a = authors.get(String(d.authorId));
    const c = d.communityId ? communityBy.get(String(d.communityId)) : null;
    const text: string = d.body ?? '';
    return {
      id: String(d._id),
      type: d.type,
      title: d.title,
      body: opts.full ? text : text.slice(0, PREVIEW_CHARS),
      bodyTruncated: !opts.full && text.length > PREVIEW_CHARS,
      tags: d.tags ?? [],
      repoUrl: d.repoUrl ?? null,
      community: c ? { slug: c.slug, name: c.name } : null,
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
  let communityId: string | null = null;
  if (input.communitySlug) {
    const c = await Community.findOne({ slug: input.communitySlug, deletedAt: null }).select('_id').lean();
    if (!c) throw notFound('Community not found');
    if (!(await CommunityMember.exists({ communityId: c._id, userId }))) {
      throw new AppError(403, 'NOT_A_MEMBER', 'Join this community to post in it');
    }
    communityId = String(c._id);
  }

  const now = new Date();
  const post = await Post.create({
    authorId: userId,
    communityId,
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

  let allowed = String(post.authorId) === userId || role === 'admin';
  if (!allowed && post.communityId) {
    // Community owners and moderators can remove posts in their community
    const m = await CommunityMember.findOne({ communityId: post.communityId, userId }).select('role').lean();
    allowed = m?.role === 'moderator' || m?.role === 'owner';
  }
  if (!allowed) throw forbidden('You can only delete your own posts');

  post.deletedAt = new Date(); // soft delete
  await post.save();
  await Profile.updateOne({ userId: post.authorId }, { $inc: { 'counts.posts': -1 } });
  return { deleted: true };
}

/**
 * Feed tabs. "For You" is a transparent heuristic, not machine learning:
 * posts from people you follow (and yourself), communities you joined, and posts tagged with
 * your skills/interests. With no follows, communities or skills it falls back to everything.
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
    const edges = await Follow.find({ followerId: viewerId }).select('followeeId').limit(2000).lean();
    const authors = [...edges.map((e) => e.followeeId), new mongoose.Types.ObjectId(viewerId)];

    if (tab === 'following') {
      and.push({ authorId: { $in: authors } });
    } else {
      const [profile, memberships] = await Promise.all([
        Profile.findOne({ userId: viewerId }).select('skills interests').lean(),
        CommunityMember.find({ userId: viewerId }).select('communityId').limit(200).lean(),
      ]);
      const joined = memberships.map((m) => m.communityId);
      const tags = [
        ...new Set([...(profile?.skills ?? []).map((s: any) => s.name), ...(profile?.interests ?? [])].map(slugTag).filter(Boolean)),
      ];
      if (edges.length || tags.length || joined.length) {
        const clauses: any[] = [{ authorId: { $in: authors } }];
        if (tags.length) clauses.push({ tags: { $in: tags } });
        if (joined.length) clauses.push({ communityId: { $in: joined } });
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

async function pageOfPosts(filter: Record<string, unknown>, { cursor, limit }: { cursor?: string; limit: number }, viewerId?: string) {
  const f: any = { ...filter, deletedAt: null };
  if (cursor) f._id = { $lt: cursor };
  const rows = await Post.find(f).sort({ _id: -1 }).limit(limit + 1).lean();
  const { page, hasMore } = sliceWithMore(rows, limit);
  return {
    items: await presentPosts(page, viewerId),
    nextCursor: hasMore ? String(page[page.length - 1]._id) : null,
    hasMore,
  };
}

export async function getCommunityPosts(slug: string, q: { cursor?: string; limit: number }, viewerId?: string) {
  const c = await Community.findOne({ slug, deletedAt: null }).select('_id').lean();
  if (!c) throw notFound('Community not found');
  return pageOfPosts({ communityId: c._id }, q, viewerId);
}

export async function getUserPosts(username: string, q: { cursor?: string; limit: number }, viewerId?: string) {
  const p: any = await Profile.findOne({ username: username.toLowerCase() }).select('userId privacy').lean();
  if (!p) throw notFound('Developer not found');
  const isSelf = viewerId === String(p.userId);
  if (!isSelf && p.privacy?.showActivity === false) return { items: [], nextCursor: null, hasMore: false };
  return pageOfPosts({ authorId: p.userId }, q, viewerId);
}