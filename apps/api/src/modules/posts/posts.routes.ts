import { Router } from 'express';
import {
  createPostSchema, cursorQuerySchema, feedQuerySchema, idParamSchema, reportSchema, updatePostSchema, voteSchema,
} from '@devsphere/shared';
import { optionalAuth, requireAuth } from '../../middleware/auth';
import { writeLimiter } from '../../middleware/rateLimit';
import { validate } from '../../middleware/validate';
import { postCommentsRouter } from '../comments/comments.routes';
import * as c from './posts.controller';

const idParam = validate(idParamSchema, 'params');

export const postsRouter = Router();
postsRouter.post('/', requireAuth, writeLimiter, validate(createPostSchema), c.create);
postsRouter.get('/:id', optionalAuth, idParam, c.get);
postsRouter.patch('/:id', requireAuth, idParam, validate(updatePostSchema), c.update);
postsRouter.delete('/:id', requireAuth, idParam, c.remove);
postsRouter.post('/:id/vote', requireAuth, idParam, validate(voteSchema), c.vote);
postsRouter.post('/:id/bookmark', requireAuth, idParam, c.bookmark);
postsRouter.delete('/:id/bookmark', requireAuth, idParam, c.unbookmark);
postsRouter.post('/:id/report', requireAuth, writeLimiter, idParam, validate(reportSchema), c.report);
postsRouter.use('/:id/comments', idParam, postCommentsRouter);

export const feedRouter = Router();
feedRouter.get('/', requireAuth, validate(feedQuerySchema, 'query'), c.feed);

export const meRouter = Router();
meRouter.get('/bookmarks', requireAuth, validate(cursorQuerySchema, 'query'), c.myBookmarks);
export const userPostsRouter = Router();
userPostsRouter.get('/:username/posts', optionalAuth, validate(cursorQuerySchema, 'query'), c.userPosts);