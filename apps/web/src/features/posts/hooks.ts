import type { ApiSuccess, CommentView, FeedTab, PostView } from '@devsphere/shared';
import {
  useInfiniteQuery, useMutation, useQuery, useQueryClient, type InfiniteData, type QueryClient,
} from '@tanstack/react-query';
import { toast } from 'sonner';
import { errMsg } from '@/lib/utils';
import { postsApi } from './api';

type Page<T> = ApiSuccess<T[]>;
const nextParam = (last: Page<unknown>) => (last.meta?.hasMore && last.meta.nextCursor ? last.meta.nextCursor : undefined);

export const postKey = (id: string) => ['post', id] as const;
export const commentsKey = (postId: string) => ['comments', postId] as const;

export const useFeed = (tab: FeedTab) =>
  useInfiniteQuery({
    queryKey: ['feed', tab],
    initialPageParam: undefined as string | undefined,
    queryFn: ({ pageParam }) => postsApi.feed(tab, pageParam),
    getNextPageParam: nextParam,
  });

export const useBookmarks = () =>
  useInfiniteQuery({
    queryKey: ['bookmarks'],
    initialPageParam: undefined as string | undefined,
    queryFn: ({ pageParam }) => postsApi.bookmarks(pageParam),
    getNextPageParam: nextParam,
  });

/** Key starts with "feed" so votes and bookmarks sync across every list. */
export const useUserPosts = (username: string, enabled = true) =>
  useInfiniteQuery({
    queryKey: ['feed', 'user', username],
    initialPageParam: undefined as string | undefined,
    queryFn: ({ pageParam }) => postsApi.userPosts(username, pageParam),
    getNextPageParam: nextParam,
    enabled,
  });

export const usePost = (id: string) =>
  useQuery({ queryKey: postKey(id), queryFn: async () => (await postsApi.get(id)).post });

/** Applies an update to one post everywhere it is cached (every feed tab, saved list, detail page). */
function patchPost(qc: QueryClient, id: string, fn: (p: PostView) => PostView) {
  const patchPages = (old?: InfiniteData<Page<PostView>>) =>
    old && { ...old, pages: old.pages.map((pg) => ({ ...pg, data: pg.data.map((p) => (p.id === id ? fn(p) : p)) })) };
  qc.setQueriesData<InfiniteData<Page<PostView>>>({ queryKey: ['feed'] }, patchPages);
  qc.setQueriesData<InfiniteData<Page<PostView>>>({ queryKey: ['bookmarks'] }, patchPages);
  qc.setQueryData<PostView>(postKey(id), (old) => (old ? fn(old) : old));
}

export function useCreatePost() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: postsApi.create,
    onSuccess: ({ post }) => {
      qc.setQueryData(postKey(post.id), post);
      qc.invalidateQueries({ queryKey: ['feed'] });
      qc.invalidateQueries({ queryKey: ['profile'] }); // post count changed
    },
  });
}

export function useDeletePost() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => postsApi.remove(id),
    onSuccess: (_r, id) => {
      qc.removeQueries({ queryKey: postKey(id) });
      qc.invalidateQueries({ queryKey: ['feed'] });
      qc.invalidateQueries({ queryKey: ['bookmarks'] });
      qc.invalidateQueries({ queryKey: ['profile'] });
    },
  });
}

/** Optimistic: the arrow updates instantly, then the score is corrected from the server's answer. */
export function useVotePost() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, value }: { id: string; value: 1 | -1 | 0 }) => postsApi.vote(id, value),
    onMutate: ({ id, value }) =>
      patchPost(qc, id, (p) => ({
        ...p,
        score: p.score - p.viewer.vote + value,
        viewer: { ...p.viewer, vote: value },
      })),
    onSuccess: (res, { id }) =>
      patchPost(qc, id, (p) => ({ ...p, score: res.score, viewer: { ...p.viewer, vote: res.value } })),
    onError: (e) => {
      toast.error(errMsg(e));
      qc.invalidateQueries({ queryKey: ['feed'] });
      qc.invalidateQueries({ queryKey: ['post'] });
    },
  });
}

export function useBookmark() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, on }: { id: string; on: boolean }) => postsApi.bookmark(id, on),
    onMutate: ({ id, on }) => patchPost(qc, id, (p) => ({ ...p, viewer: { ...p.viewer, bookmarked: on } })),
    onError: (e, { id, on }) => {
      patchPost(qc, id, (p) => ({ ...p, viewer: { ...p.viewer, bookmarked: !on } }));
      toast.error(errMsg(e));
    },
    onSettled: () => qc.invalidateQueries({ queryKey: ['bookmarks'] }),
  });
}

/* ---------- comments ---------- */

export const useComments = (postId: string) =>
  useInfiniteQuery({
    queryKey: commentsKey(postId),
    initialPageParam: undefined as string | undefined,
    queryFn: ({ pageParam }) => postsApi.comments(postId, pageParam),
    getNextPageParam: nextParam,
  });

export function useCreateComment(postId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ body, parentId }: { body: string; parentId?: string }) => postsApi.createComment(postId, body, parentId),
    onSuccess: () => {
      // A reply lands mid-thread (possibly on a later page), so refetch instead of guessing its position
      qc.invalidateQueries({ queryKey: commentsKey(postId) });
      qc.invalidateQueries({ queryKey: postKey(postId) });
      qc.invalidateQueries({ queryKey: ['feed'] });
    },
  });
}

export function useDeleteComment(postId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => postsApi.deleteComment(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: commentsKey(postId) }),
  });
}

export function useVoteComment(postId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, value }: { id: string; value: 1 | -1 | 0 }) => postsApi.voteComment(id, value),
    onSuccess: (res, { id }) =>
      qc.setQueryData<InfiniteData<Page<CommentView>>>(commentsKey(postId), (old) =>
        old && {
          ...old,
          pages: old.pages.map((pg) => ({
            ...pg,
            data: pg.data.map((c) => (c.id === id ? { ...c, score: res.score, viewer: { ...c.viewer, vote: res.value } } : c)),
          })),
        },
      ),
    onError: (e) => toast.error(errMsg(e)),
  });
}