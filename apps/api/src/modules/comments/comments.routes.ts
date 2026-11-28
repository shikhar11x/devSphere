import { Router } from 'express';
import {
  commentsQuerySchema, createCommentSchema, idParamSchema, reportSchema, updateCommentSchema, voteSchema,
} from '@devsphere/shared';
import { asyncHandler, ok } from '../../lib/http';
import { optionalAuth, requireAuth } from '../../middleware/auth';
import { writeLimiter } from '../../middleware/rateLimit';
import { validate } from '../../middleware/validate';
import * as engagement from '../engagement/engagement.service';
import * as comments from './comments.service';

const uid = (req: any) => req.auth!.userId as string;
const idParam = validate(idParamSchema, 'params');

// Mounted at /posts/:id/comments
export const postCommentsRouter = Router({ mergeParams: true });
postCommentsRouter.get(
  '/',
  optionalAuth,
  validate(commentsQuerySchema, 'query'),
  asyncHandler(async (req, res) => {
    const { items, nextCursor, hasMore } = await comments.listComments(req.params.id, req.query as any, req.auth?.userId);
    ok(res, items, 200, { nextCursor, hasMore });
  }),
);
postCommentsRouter.post(
  '/',
  requireAuth,
  writeLimiter,
  validate(createCommentSchema),
  asyncHandler(async (req, res) => ok(res, { comment: await comments.createComment(uid(req), req.params.id, req.body) }, 201)),
);

// Mounted at /comments
export const commentsRouter = Router();
commentsRouter.patch(
  '/:id',
  requireAuth,
  idParam,
  validate(updateCommentSchema),
  asyncHandler(async (req, res) => ok(res, { comment: await comments.updateComment(uid(req), req.params.id, req.body.body) })),
);
commentsRouter.delete(
  '/:id',
  requireAuth,
  idParam,
  asyncHandler(async (req, res) => ok(res, await comments.deleteComment(uid(req), req.auth!.role, req.params.id))),
);
commentsRouter.post(
  '/:id/vote',
  requireAuth,
  idParam,
  validate(voteSchema),
  asyncHandler(async (req, res) => ok(res, await engagement.castVote('comment', uid(req), req.params.id, req.body.value))),
);
commentsRouter.post(
  '/:id/report',
  requireAuth,
  writeLimiter,
  idParam,
  validate(reportSchema),
  asyncHandler(async (req, res) => ok(res, await engagement.reportContent('comment', uid(req), req.params.id, req.body), 201)),
);