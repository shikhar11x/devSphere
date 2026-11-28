import { Router } from 'express';
import { onboardingStepSchema, updateProfileSchema } from '@devsphere/shared';
import { optionalAuth, requireAuth } from '../../middleware/auth';
import { validate } from '../../middleware/validate';
import * as c from './profiles.controller';

export const profilesRouter = Router();
// Order matters: fixed paths must come before "/:username"
profilesRouter.get('/username-available', c.checkUsername);
profilesRouter.get('/me', requireAuth, c.getMe);
profilesRouter.patch('/me', requireAuth, validate(updateProfileSchema), c.updateMe);
profilesRouter.get('/:username', optionalAuth, c.getByUsername);

export const onboardingRouter = Router();
onboardingRouter.post('/step', requireAuth, validate(onboardingStepSchema), c.onboardingStep);
onboardingRouter.post('/complete', requireAuth, c.onboardingComplete);