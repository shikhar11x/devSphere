import type { ProfileView, UpdateProfileInput } from '@devsphere/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ME_KEY } from '@/features/auth/hooks';
import { profilesApi } from './api';

export const MY_PROFILE_KEY = ['profile', 'me'] as const; // "me" is a reserved username, so no key clash
export const profileKey = (username: string) => ['profile', username] as const;

export const useMyProfile = () =>
  useQuery({ queryKey: MY_PROFILE_KEY, queryFn: async () => (await profilesApi.me()).profile });

export const useProfile = (username: string) =>
  useQuery({ queryKey: profileKey(username), queryFn: async () => (await profilesApi.byUsername(username)).profile });

export function useUpdateProfile() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: UpdateProfileInput) => profilesApi.update(input),
    onSuccess: ({ profile }) => {
      qc.setQueryData(MY_PROFILE_KEY, profile);
      qc.setQueryData(profileKey(profile.username), profile);
      qc.invalidateQueries({ queryKey: ME_KEY }); // display name may have changed
    },
  });
}

/** Onboarding: save this step's fields, then record progress. */
export function useSaveOnboardingStep() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ patch, step }: { patch: UpdateProfileInput; step: number }) => {
      await profilesApi.update(patch);
      return profilesApi.saveStep(step);
    },
    onSuccess: ({ profile }) => qc.setQueryData(MY_PROFILE_KEY, profile),
  });
}

export function useCompleteOnboarding() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: profilesApi.completeOnboarding,
    onSuccess: async ({ profile }) => {
      qc.setQueryData(MY_PROFILE_KEY, profile);
      // Wait for the session user to refresh so route guards see onboardingCompleted = true
      await qc.invalidateQueries({ queryKey: ME_KEY });
    },
  });
}

export function useToggleFollow(username: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (follow: boolean) => (follow ? profilesApi.follow(username) : profilesApi.unfollow(username)),
    onSuccess: (res) => {
      qc.setQueryData<ProfileView>(profileKey(username), (old) =>
        old
          ? {
              ...old,
              counts: { ...old.counts, followers: res.followers },
              viewer: { ...old.viewer, isFollowing: res.following },
            }
          : old,
      );
      qc.invalidateQueries({ queryKey: MY_PROFILE_KEY }); // my "following" count changed
    },
  });
}