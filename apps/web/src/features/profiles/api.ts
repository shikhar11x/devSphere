import type { ProfileView, UpdateProfileInput } from '@devsphere/shared';
import { api } from '@/lib/apiClient';

export const profilesApi = {
  me: () => api.get<{ profile: ProfileView }>('/profiles/me'),
  byUsername: (username: string) => api.get<{ profile: ProfileView }>(`/profiles/${encodeURIComponent(username)}`),
  update: (input: UpdateProfileInput) => api.patch<{ profile: ProfileView }>('/profiles/me', input),
  saveStep: (step: number) => api.post<{ profile: ProfileView }>('/onboarding/step', { step }),
  completeOnboarding: () => api.post<{ profile: ProfileView }>('/onboarding/complete'),
  follow: (username: string) => api.post<{ following: boolean; followers: number }>(`/users/${username}/follow`),
  unfollow: (username: string) => api.delete<{ following: boolean; followers: number }>(`/users/${username}/follow`),
};