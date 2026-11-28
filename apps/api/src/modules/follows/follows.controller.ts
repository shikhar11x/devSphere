import { asyncHandler, ok } from '../../lib/http';
import * as follows from './follows.service';

export const follow = asyncHandler(async (req, res) => {
  ok(res, await follows.follow(req.auth!.userId, req.params.username));
});

export const unfollow = asyncHandler(async (req, res) => {
  ok(res, await follows.unfollow(req.auth!.userId, req.params.username));
});

const list = (kind: 'followers' | 'following') =>
  asyncHandler(async (req, res) => {
    const { items, nextCursor, hasMore } = await follows.listEdges(
      kind,
      req.params.username,
      req.query as any,
      req.auth?.userId,
    );
    ok(res, items, 200, { nextCursor, hasMore });
  });

export const followers = list('followers');
export const following = list('following');