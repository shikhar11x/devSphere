import { Router } from 'express';
import { cursorQuerySchema, markReadSchema } from '@devsphere/shared';
import { asyncHandler, ok } from '../../lib/http';
import { requireAuth } from '../../middleware/auth';
import { validate } from '../../middleware/validate';
import * as svc from './notifications.service';

const uid = (req: any) => req.auth!.userId as string;

export const notificationsRouter = Router();
notificationsRouter.use(requireAuth);

notificationsRouter.get('/', validate(cursorQuerySchema, 'query'), asyncHandler(async (req, res) => {
  const { items, nextCursor, hasMore } = await svc.listNotifications(uid(req), req.query as any);
  ok(res, items, 200, { nextCursor, hasMore });
}));

notificationsRouter.get('/unread-count', asyncHandler(async (req, res) => {
  ok(res, { count: await svc.unreadCount(uid(req)) });
}));

notificationsRouter.post('/read', validate(markReadSchema), asyncHandler(async (req, res) => {
  ok(res, await svc.markRead(uid(req), req.body.ids));
}));