import type { ApiSuccess } from '@devsphere/shared';
import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { errMsg } from '@/lib/utils';
import { communitiesApi } from './api';

const nextParam = (last: ApiSuccess<unknown[]>) => (last.meta?.hasMore && last.meta.nextCursor ? last.meta.nextCursor : undefined);

export const useCommunities = (q: string) =>
  useInfiniteQuery({
    queryKey: ['communities', 'list', q],
    initialPageParam: undefined as string | undefined,
    queryFn: ({ pageParam }) => communitiesApi.list(q, pageParam),
    getNextPageParam: nextParam,
  });

export const useMyCommunities = () =>
  useQuery({ queryKey: ['communities', 'mine'], queryFn: async () => (await communitiesApi.mine()).communities });

export const useCommunity = (slug: string) =>
  useQuery({ queryKey: ['community', slug], queryFn: async () => (await communitiesApi.get(slug)).community });

/** Key starts with "feed", so votes and bookmarks on these posts update everywhere automatically. */
export const useCommunityPosts = (slug: string) =>
  useInfiniteQuery({
    queryKey: ['feed', 'community', slug],
    initialPageParam: undefined as string | undefined,
    queryFn: ({ pageParam }) => communitiesApi.posts(slug, pageParam),
    getNextPageParam: nextParam,
  });

export const useCommunityMembers = (slug: string) =>
  useInfiniteQuery({
    queryKey: ['community-members', slug],
    initialPageParam: undefined as string | undefined,
    queryFn: ({ pageParam }) => communitiesApi.members(slug, pageParam),
    getNextPageParam: nextParam,
  });

export function useCreateCommunity() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: communitiesApi.create,
    onSuccess: () => qc.invalidateQueries({ queryKey: ['communities'] }),
  });
}

export function useMembership(slug: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (join: boolean) => (join ? communitiesApi.join(slug) : communitiesApi.leave(slug)),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['communities'] });
      qc.invalidateQueries({ queryKey: ['community', slug] });
      qc.invalidateQueries({ queryKey: ['community-members', slug] });
      qc.invalidateQueries({ queryKey: ['feed'] });
    },
    onError: (e) => toast.error(errMsg(e)),
  });
}

export function useSetModerator(slug: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ username, on }: { username: string; on: boolean }) => communitiesApi.setModerator(slug, username, on),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['community-members', slug] }),
    onError: (e) => toast.error(errMsg(e)),
  });
}