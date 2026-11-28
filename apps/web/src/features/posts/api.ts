import type { CommentView, CreatePostInput, FeedTab, PostView } from '@devsphere/shared';
import { api } from '@/lib/apiClient';

const q = (cursor?: string) => (cursor ? `cursor=${encodeURIComponent(cursor)}` : '');

export const postsApi = {
  feed: (tab: FeedTab, cursor?: string) => api.page<PostView>(`/feed?tab=${tab}&${q(cursor)}`),
  bookmarks: (cursor?: string) => api.page<PostView>(`/me/bookmarks?${q(cursor)}`),
  userPosts: (username: string, cursor?: string) => api.page<PostView>(`/users/${username}/posts?${q(cursor)}`),
  get: (id: string) => api.get<{ post: PostView }>(`/posts/${id}`),
  create: (input: CreatePostInput) => api.post<{ post: PostView }>('/posts', input),
  remove: (id: string) => api.delete<{ deleted: boolean }>(`/posts/${id}`),
  vote: (id: string, value: 1 | -1 | 0) =>
    api.post<{ value: number; score: number }>(`/posts/${id}/vote`, { value }),
  bookmark: (id: string, on: boolean) =>
    on ? api.post<{ bookmarked: boolean }>(`/posts/${id}/bookmark`) : api.delete<{ bookmarked: boolean }>(`/posts/${id}/bookmark`),
  report: (kind: 'posts' | 'comments', id: string, reason: string) =>
    api.post<{ reported: boolean }>(`/${kind}/${id}/report`, { reason }),

  comments: (postId: string, cursor?: string) => api.page<CommentView>(`/posts/${postId}/comments?${q(cursor)}`),
  createComment: (postId: string, body: string, parentId?: string) =>
    api.post<{ comment: CommentView }>(`/posts/${postId}/comments`, { body, ...(parentId ? { parentId } : {}) }),
  deleteComment: (id: string) => api.delete<{ deleted: boolean }>(`/comments/${id}`),
  voteComment: (id: string, value: 1 | -1 | 0) =>
    api.post<{ value: number; score: number }>(`/comments/${id}/vote`, { value }),
};