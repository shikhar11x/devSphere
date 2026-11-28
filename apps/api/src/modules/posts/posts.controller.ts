import { asyncHandler, ok } from '../../lib/http';
import * as engagement from '../engagement/engagement.service';
import * as posts from './posts.service';

const uid = (req: any) => req.auth!.userId as string;

export const create = asyncHandler(async (req, res) => ok(res, { post: await posts.createPost(uid(req), req.body) }, 201));
export const get = asyncHandler(async (req, res) => ok(res, { post: await posts.getPost(req.params.id, req.auth?.userId) }));
export const update = asyncHandler(async (req, res) =>
  ok(res, { post: await posts.updatePost(uid(req), req.params.id, req.body) }),
);
export const remove = asyncHandler(async (req, res) =>
  ok(res, await posts.deletePost(uid(req), req.auth!.role, req.params.id)),
);

export const feed = asyncHandler(async (req, res) => {
  const { items, nextCursor, hasMore } = await posts.getFeed(uid(req), req.query as any);
  ok(res, items, 200, { nextCursor, hasMore });
});

export const vote = asyncHandler(async (req, res) =>
  ok(res, await engagement.castVote('post', uid(req), req.params.id, req.body.value)),
);
export const bookmark = asyncHandler(async (req, res) => ok(res, await engagement.addBookmark(uid(req), req.params.id)));
export const unbookmark = asyncHandler(async (req, res) => ok(res, await engagement.removeBookmark(uid(req), req.params.id)));
export const report = asyncHandler(async (req, res) =>
  ok(res, await engagement.reportContent('post', uid(req), req.params.id, req.body), 201),
);

export const myBookmarks = asyncHandler(async (req, res) => {
  const { items, nextCursor, hasMore } = await engagement.listBookmarks(uid(req), req.query as any);
  ok(res, items, 200, { nextCursor, hasMore });
});
export const userPosts = asyncHandler(async (req, res) => {
  const { items, nextCursor, hasMore } = await posts.getUserPosts(req.params.username, req.query as any, req.auth?.userId);
  ok(res, items, 200, { nextCursor, hasMore });
});