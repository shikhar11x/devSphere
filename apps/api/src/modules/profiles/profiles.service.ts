import { ONBOARDING_STEPS, type UpdateProfileInput } from '@devsphere/shared';
import { AppError, notFound } from '../../lib/errors';
import { Profile } from '../auth/auth.models';
import { Follow } from '../follows/follows.model';

const dedupe = (items: string[]) => {
  const seen = new Set<string>();
  return items.filter((i) => {
    const k = i.toLowerCase();
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  });
};

function flatten(prefix: string, obj: Record<string, unknown> | undefined, out: Record<string, unknown>) {
  if (!obj) return;
  for (const [k, v] of Object.entries(obj)) if (v !== undefined) out[`${prefix}.${k}`] = v;
}

const COLLAB_DEFAULTS = {
  lookingForTeammates: false,
  lookingForCofounder: false,
  openToOpenSource: false,
  seekingInternships: false,
  openToFreelance: false,
  openToMentoring: false,
};
const PRIVACY_DEFAULTS = { showLocation: true, showActivity: true, searchable: true };

export function presentProfile(p: any, opts: { isSelf: boolean; isFollowing?: boolean }) {
  const privacy = p.privacy ?? {};
  return {
    username: p.username,
    displayName: p.displayName,
    avatarUrl: p.avatarUrl ?? null,
    headline: p.headline ?? '',
    bio: p.bio ?? '',
    profileType: p.profileType ?? null,
    experienceLevel: p.experienceLevel ?? null,
    location: opts.isSelf || privacy.showLocation !== false ? p.location ?? '' : null,
    skills: (p.skills ?? []).map((s: any) => ({ name: s.name, source: s.source })),
    interests: p.interests ?? [],
    collaboration: { ...COLLAB_DEFAULTS, ...(p.collaboration ?? {}) },
    links: p.links ?? {},
    counts: {
      followers: p.counts?.followers ?? 0,
      following: p.counts?.following ?? 0,
      posts: p.counts?.posts ?? 0,
    },
    createdAt: p.createdAt,
    viewer: { isSelf: opts.isSelf, isFollowing: !!opts.isFollowing },
    // Private settings are only returned to the owner
    ...(opts.isSelf
      ? {
          privacy: { ...PRIVACY_DEFAULTS, ...privacy },
          onboardingStep: p.onboardingStep ?? 0,
          onboardingCompleted: !!p.onboardingCompletedAt,
        }
      : {}),
  };
}

export async function getMyProfile(userId: string) {
  const profile = await Profile.findOne({ userId }).lean();
  if (!profile) throw notFound('Profile not found');
  return presentProfile(profile, { isSelf: true });
}

export async function getPublicProfile(username: string, viewerId?: string) {
  const profile = await Profile.findOne({ username: username.toLowerCase() }).lean();
  if (!profile) throw notFound('Developer not found');
  const isSelf = viewerId === String(profile.userId);
  const isFollowing =
    viewerId && !isSelf
      ? !!(await Follow.exists({ followerId: viewerId, followeeId: profile.userId }))
      : false;
  return presentProfile(profile, { isSelf, isFollowing });
}

export async function usernameAvailable(username: string) {
  return !(await Profile.exists({ username }));
}

export async function updateMyProfile(userId: string, input: UpdateProfileInput) {
  const set: Record<string, unknown> = {};
  for (const key of ['displayName', 'headline', 'bio', 'profileType', 'experienceLevel', 'location'] as const) {
    if (input[key] !== undefined) set[key] = input[key];
  }
  if (input.skills) set.skills = dedupe(input.skills).map((name) => ({ name, source: 'self_declared' }));
  if (input.interests) set.interests = dedupe(input.interests);
  flatten('collaboration', input.collaboration, set);
  flatten('links', input.links, set);
  flatten('privacy', input.privacy, set);

  const profile = Object.keys(set).length
    ? await Profile.findOneAndUpdate({ userId }, { $set: set }, { new: true, runValidators: true }).lean()
    : await Profile.findOne({ userId }).lean();
  if (!profile) throw notFound('Profile not found');
  return presentProfile(profile, { isSelf: true });
}

export async function saveOnboardingStep(userId: string, step: number) {
  // $max: progress never goes backwards
  await Profile.updateOne({ userId }, { $max: { onboardingStep: step } });
  return getMyProfile(userId);
}

export async function completeOnboarding(userId: string) {
  const profile = await Profile.findOne({ userId });
  if (!profile) throw notFound('Profile not found');

  const missing: string[] = [];
  if (!profile.profileType) missing.push('your current role');
  if (!profile.experienceLevel) missing.push('your experience level');
  if (!profile.skills?.length) missing.push('at least one skill');
  if (missing.length) {
    throw new AppError(400, 'ONBOARDING_INCOMPLETE', `Please add ${missing.join(', ')} to finish`, { missing });
  }

  profile.onboardingCompletedAt ??= new Date();
  profile.onboardingStep = ONBOARDING_STEPS;
  await profile.save();
  return getMyProfile(userId);
}