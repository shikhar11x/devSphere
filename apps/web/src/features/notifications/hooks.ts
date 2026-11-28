import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { notificationsApi } from './api';

export const useNotifications = () =>
  useInfiniteQuery({
    queryKey: ['notifications'],
    initialPageParam: undefined as string | undefined,
    queryFn: ({ pageParam }) => notificationsApi.list(pageParam),
    getNextPageParam: (last) => (last.meta?.hasMore && last.meta.nextCursor ? last.meta.nextCursor : undefined),
  });

/** Polls every 30s while the tab is visible. Real-time delivery arrives with Socket.io in Phase 3. */
export const useUnreadCount = () =>
  useQuery({
    queryKey: ['unread-count'],
    queryFn: async () => (await notificationsApi.unreadCount()).count,
    refetchInterval: 30_000,
    staleTime: 15_000,
  });

export function useMarkRead() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (ids?: string[]) => notificationsApi.markRead(ids),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['notifications'] });
      qc.invalidateQueries({ queryKey: ['unread-count'] });
    },
  });
}