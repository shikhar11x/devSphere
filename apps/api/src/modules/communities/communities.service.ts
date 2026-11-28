import type {
  CommunitiesQuery, CommunityRole, CreateCommunityInput, CursorQuery, UpdateCommunityInput,
} from '@devsphere/shared';
import mongoose from 'mongoose';
import { env } from '../../config/env';
import { AppError, forbidden, notFound } from '../../lib/errors';
import { decodeCursor, encodeCursor, sliceWithMore } from '../../lib/pagination';
import { Profile, User } from '../auth/auth.models';
import { Community, CommunityMember } from './communities.models';

const escapeRegex = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

function present(c: any, role: CommunityRole | null) {
  return {
    slug: c.slug,
    name: c.name,
    description: c.description,
    rules: c.rules ?? [],
    tags: c.tags ?? [],
    memberCount: c.memberCount,
    createdAt: c.createdAt,
    viewer: { role },
  };
}

async function bySlug(slug: string) {
  const c = await Community.findOne({ slug, deletedAt: null });
  if (!c) throw notFound('Community not found');
  return c;
}

async function roleOf(communityId: unknown, userId?: string): Promise<CommunityRole | null> {
  if (!userId) return null;
  const m = await CommunityMember.findOne({ communityId, userId }).select('role').lean();
  return (m?.role as CommunityRole) ?? null;
}

async function rolesFor(userId: string | undefined, communityIds: unknown[]) {
  const map = new Map<string, CommunityRole>();
  if (!userId || !communityIds.length) return map;
  const rows = await CommunityMember.find({ userId, communityId: { $in: communityIds } }).select('communityId role').lean();
  rows.forEach((r) => map.set(String(r.communityId), r.role as CommunityRole));
  return map;
}

export async function listCommunities(viewerId: string | undefined, { q, cursor, limit }: CommunitiesQuery) {
  const and: any[] = [{ deletedAt: null }];
  if (q) {
    const re = new RegExp(escapeRegex(q), 'i');
    and.push({ $or: [{ name: re }, { slug: re }, { tags: re }] });
  }
  if (cursor) {
    const cur = decodeCursor(cursor);
    if (!mongoose.isValidObjectId(cur.id) || typeof cur.v !== 'number') {
      throw new AppError(400, 'INVALID_CURSOR', 'Invalid pagination cursor');
    }
    and.push({ $or: [{ memberCount: { $lt: cur.v } }, { memberCount: cur.v, _id: { $lt: cur.id } }] });
  }

  const rows = await Community.find({ $and: and }).sort({ memberCount: -1, _id: -1 }).limit(limit + 1).lean();
  const { page, hasMore } = sliceWithMore(rows, limit);
  const roles = await rolesFor(viewerId, page.map((c) => c._id));
  const last: any = page[page.length - 1];
  return {
    items: page.map((c) => present(c, roles.get(String(c._id)) ?? null)),
    nextCursor: hasMore ? encodeCursor({ id: String(last._id), v: last.memberCount }) : null,
    hasMore,
  };
}

export async function myCommunities(userId: string) {
  const memberships = await CommunityMember.find({ userId }).limit(200).lean();
  const roles = new Map(memberships.map((m) => [String(m.communityId), m.role as CommunityRole]));
  const rows = await Community.find({ _id: { $in: memberships.map((m) => m.communityId) }, deletedAt: null })
    .sort({ name: 1 })
    .lean();
  return rows.map((c) => present(c, roles.get(String(c._id)) ?? null));
}

export async function createCommunity(userId: string, input: CreateCommunityInput) {
  const user: any = await User.findById(userId).select('createdAt').lean();
  const ageDays = (Date.now() - new Date(user.createdAt).getTime()) / 86_400_000;
  if (ageDays < env.COMMUNITY_MIN_ACCOUNT_AGE_DAYS) {
    throw new AppError(403, 'ACCOUNT_TOO_NEW', `Accounts must be at least ${env.COMMUNITY_MIN_ACCOUNT_AGE_DAYS} days old to create a community`);
  }
  if (await Community.exists({ slug: input.slug })) {
    throw new AppError(409, 'SLUG_TAKEN', 'That address is already taken');
  }

  let community;
  try {
    community = await Community.create({ ...input, createdBy: userId, memberCount: 1 });
  } catch (e: any) {
    if (e?.code === 11000) throw new AppError(409, 'SLUG_TAKEN', 'That address is already taken');
    throw e;
  }
  await CommunityMember.create({ communityId: community._id, userId, role: 'owner' });
  return present(community.toObject(), 'owner');
}

export async function getCommunity(slug: string, viewerId?: string) {
  const c = await bySlug(slug);
  return present(c.toObject(), await roleOf(c._id, viewerId));
}

export async function updateCommunity(userId: string, slug: string, input: UpdateCommunityInput) {
  const c = await bySlug(slug);
  const role = await roleOf(c._id, userId);
  if (role !== 'owner' && role !== 'moderator') throw forbidden('Only moderators can edit this community');
  if (input.description !== undefined) c.description = input.description;
  if (input.rules !== undefined) c.set('rules', input.rules);
  if (input.tags !== undefined) c.set('tags', input.tags);
  await c.save();
  return present(c.toObject(), role);
}

export async function joinCommunity(userId: string, slug: string) {
  const c = await bySlug(slug);
  try {
    await CommunityMember.create({ communityId: c._id, userId, role: 'member' });
    await Community.updateOne({ _id: c._id }, { $inc: { memberCount: 1 } });
  } catch (e: any) {
    if (e?.code !== 11000) throw e; // already a member: idempotent
  }
  const fresh = await Community.findById(c._id).select('memberCount').lean();
  return { role: await roleOf(c._id, userId), memberCount: fresh?.memberCount ?? c.memberCount };
}

export async function leaveCommunity(userId: string, slug: string) {
  const c = await bySlug(slug);
  const m = await CommunityMember.findOne({ communityId: c._id, userId });
  if (m) {
    if (m.role === 'owner') {
      throw new AppError(400, 'OWNER_CANNOT_LEAVE', 'Owners cannot leave their own community (ownership transfer is not built yet)');
    }
    const { deletedCount } = await CommunityMember.deleteOne({ _id: m._id });
    if (deletedCount) await Community.updateOne({ _id: c._id }, { $inc: { memberCount: -1 } });
  }
  const fresh = await Community.findById(c._id).select('memberCount').lean();
  return { role: null, memberCount: fresh?.memberCount ?? c.memberCount };
}

export async function listMembers(slug: string, { cursor, limit }: CursorQuery) {
  const c = await bySlug(slug);
  const filter: Record<string, unknown> = { communityId: c._id };
  if (cursor) filter._id = { $gt: cursor };
  const rows = await CommunityMember.find(filter).sort({ _id: 1 }).limit(limit + 1).lean(); // oldest first, owner on top
  const { page, hasMore } = sliceWithMore(rows, limit);

  const profiles = await Profile.find({ userId: { $in: page.map((m) => m.userId) } })
    .select('userId username displayName avatarUrl headline')
    .lean();
  const byUser = new Map(profiles.map((p) => [String(p.userId), p]));
  const items = page
    .map((m) => {
      const p = byUser.get(String(m.userId));
      return p
        ? { username: p.username, displayName: p.displayName, avatarUrl: p.avatarUrl ?? null, headline: p.headline ?? '', role: m.role as CommunityRole }
        : null;
    })
    .filter((x): x is NonNullable<typeof x> => !!x);
  return { items, nextCursor: hasMore ? String(page[page.length - 1]._id) : null, hasMore };
}

export async function setModerator(ownerId: string, slug: string, username: string, makeMod: boolean) {
  const c = await bySlug(slug);
  if ((await roleOf(c._id, ownerId)) !== 'owner') throw forbidden('Only the owner can manage moderators');

  const target = await Profile.findOne({ username: username.toLowerCase() }).select('userId').lean();
  if (!target) throw notFound('Developer not found');
  const m = await CommunityMember.findOne({ communityId: c._id, userId: target.userId });
  if (!m) throw new AppError(400, 'NOT_A_MEMBER', 'That developer has not joined this community');
  if (m.role === 'owner') throw new AppError(400, 'IS_OWNER', 'The owner role cannot be changed');

  m.role = makeMod ? 'moderator' : 'member';
  await m.save();
  return { username: username.toLowerCase(), role: m.role };
}