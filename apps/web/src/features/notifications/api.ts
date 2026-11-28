import type { NotificationView } from '@devsphere/shared';
import { api } from '@/lib/apiClient';

export const notificationsApi = {
  list: (cursor?: string) => api.page<NotificationView>(`/notifications${cursor ? `?cursor=${encodeURIComponent(cursor)}` : ''}`),
  unreadCount: () => api.get<{ count: number }>('/notifications/unread-count'),
  markRead: (ids?: string[]) => api.post<{ count: number }>('/notifications/read', ids ? { ids } : {}),
};