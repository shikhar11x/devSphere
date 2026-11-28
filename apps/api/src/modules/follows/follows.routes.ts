import { Router } from 'express';
import { cursorQuerySchema } from '@devsphere/shared';
import { optionalAuth, requireAuth } from '../../middleware/auth';
import { validate } from '../../middleware/validate';
import * as c from './follows.controller';

export const followsRouter = Router();
followsRouter.post('/:username/follow', requireAuth, c.follow);
followsRouter.delete('/:username/follow', requireAuth, c.unfollow);
followsRouter.get('/:username/followers', optionalAuth, validate(cursorQuerySchema, 'query'), c.followers);
followsRouter.get('/:username/following', optionalAuth, validate(cursorQuerySchema, 'query'), c.following);