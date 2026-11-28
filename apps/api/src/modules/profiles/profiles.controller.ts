import { usernameSchema } from '@devsphere/shared';
import { asyncHandler, ok } from '../../lib/http';
import * as profiles from './profiles.service';

export const getMe = asyncHandler(async (req, res) => {
  ok(res, { profile: await profiles.getMyProfile(req.auth!.userId) });
});

export const updateMe = asyncHandler(async (req, res) => {
  ok(res, { profile: await profiles.updateMyProfile(req.auth!.userId, req.body) });
});

export const getByUsername = asyncHandler(async (req, res) => {
  ok(res, { profile: await profiles.getPublicProfile(req.params.username, req.auth?.userId) });
});

// Always 200 so the UI can show the reason inline while the user types
export const checkUsername = asyncHandler(async (req, res) => {
  const parsed = usernameSchema.safeParse(req.query.u);
  if (!parsed.success) {
    return ok(res, { available: false, reason: parsed.error.issues[0]?.message ?? 'Invalid username' });
  }
  const available = await profiles.usernameAvailable(parsed.data);
  ok(res, { available, reason: available ? null : 'That username is taken' });
});

export const onboardingStep = asyncHandler(async (req, res) => {
  ok(res, { profile: await profiles.saveOnboardingStep(req.auth!.userId, req.body.step) });
});

export const onboardingComplete = asyncHandler(async (req, res) => {
  ok(res, { profile: await profiles.completeOnboarding(req.auth!.userId) });
});