import { Router } from 'express';
import {
  communitiesQuerySchema, createCommunitySchema, cursorQuerySchema, moderatorSchema, modParamSchema,
  slugParamSchema, updateCommunitySchema,
} from '@devsphere/shared';
import { asyncHandler, ok } from '../../lib/http';
import { optionalAuth, requireAuth } from '../../middleware/auth';
import { writeLimiter } from '../../middleware/rateLimit';
import { validate } from '../../middleware/validate';
import * as posts from '../posts/posts.service';
import * as svc from './communities.service';

const uid = (req: any) => req.auth!.userId as string;
const slug = validate(slugParamSchema, 'params');
const cursorQuery = validate(cursorQuerySchema, 'query');

export const communitiesRouter = Router();

communitiesRouter.get('/', optionalAuth, validate(communitiesQuerySchema, 'query'), asyncHandler(async (req, res) => {
  const { items, nextCursor, hasMore } = await svc.listCommunities(req.auth?.userId, req.query as any);
  ok(res, items, 200, { nextCursor, hasMore });
}));

// Must stay above "/:slug"
communitiesRouter.get('/mine', requireAuth, asyncHandler(async (req, res) => {
  ok(res, { communities: await svc.myCommunities(uid(req)) });
}));

communitiesRouter.post('/', requireAuth, writeLimiter, validate(createCommunitySchema), asyncHandler(async (req, res) => {
  ok(res, { community: await svc.createCommunity(uid(req), req.body) }, 201);
}));

communitiesRouter.get('/:slug', optionalAuth, slug, asyncHandler(async (req, res) => {
  ok(res, { community: await svc.getCommunity(req.params.slug, req.auth?.userId) });
}));

communitiesRouter.patch('/:slug', requireAuth, slug, validate(updateCommunitySchema), asyncHandler(async (req, res) => {
  ok(res, { community: await svc.updateCommunity(uid(req), req.params.slug, req.body) });
}));

communitiesRouter.post('/:slug/membership', requireAuth, slug, asyncHandler(async (req, res) => {
  ok(res, await svc.joinCommunity(uid(req), req.params.slug));
}));

communitiesRouter.delete('/:slug/membership', requireAuth, slug, asyncHandler(async (req, res) => {
  ok(res, await svc.leaveCommunity(uid(req), req.params.slug));
}));

communitiesRouter.get('/:slug/members', optionalAuth, slug, cursorQuery, asyncHandler(async (req, res) => {
  const { items, nextCursor, hasMore } = await svc.listMembers(req.params.slug, req.query as any);
  ok(res, items, 200, { nextCursor, hasMore });
}));

communitiesRouter.get('/:slug/posts', optionalAuth, slug, cursorQuery, asyncHandler(async (req, res) => {
  const { items, nextCursor, hasMore } = await posts.getCommunityPosts(req.params.slug, req.query as any, req.auth?.userId);
  ok(res, items, 200, { nextCursor, hasMore });
}));

communitiesRouter.post('/:slug/moderators', requireAuth, slug, validate(moderatorSchema), asyncHandler(async (req, res) => {
  ok(res, await svc.setModerator(uid(req), req.params.slug, req.body.username, true));
}));

communitiesRouter.delete('/:slug/moderators/:username', requireAuth, validate(modParamSchema, 'params'), asyncHandler(async (req, res) => {
  ok(res, await svc.setModerator(uid(req), req.params.slug, req.params.username, false));
}));