import type { CommunityMemberView, CommunityView, CreateCommunityInput, PostView } from '@devsphere/shared';
import { api } from '@/lib/apiClient';

const qs = (o: Record<string, string | undefined>) =>
  new URLSearchParams(Object.entries(o).filter(([, v]) => v) as [string, string][]).toString();

export const communitiesApi = {
  list: (q: string, cursor?: string) => api.page<CommunityView>(`/communities?${qs({ q, cursor })}`),
  mine: () => api.get<{ communities: CommunityView[] }>('/communities/mine'),
  get: (slug: string) => api.get<{ community: CommunityView }>(`/communities/${slug}`),
  create: (input: CreateCommunityInput) => api.post<{ community: CommunityView }>('/communities', input),
  join: (slug: string) => api.post<{ role: string | null; memberCount: number }>(`/communities/${slug}/membership`),
  leave: (slug: string) => api.delete<{ role: string | null; memberCount: number }>(`/communities/${slug}/membership`),
  members: (slug: string, cursor?: string) => api.page<CommunityMemberView>(`/communities/${slug}/members?${qs({ cursor })}`),
  posts: (slug: string, cursor?: string) => api.page<PostView>(`/communities/${slug}/posts?${qs({ cursor })}`),
  setModerator: (slug: string, username: string, on: boolean) =>
    on
      ? api.post<{ role: string }>(`/communities/${slug}/moderators`, { username })
      : api.delete<{ role: string }>(`/communities/${slug}/moderators/${username}`),
};