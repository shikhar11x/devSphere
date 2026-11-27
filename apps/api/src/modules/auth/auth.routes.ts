import { Router } from 'express';
import {
  changePasswordSchema, forgotPasswordSchema, loginSchema, registerSchema, resetPasswordSchema,
} from '@devsphere/shared';
import { requireAuth } from '../../middleware/auth';
import { authLimiter } from '../../middleware/rateLimit';
import { validate } from '../../middleware/validate';
import * as c from './auth.controller';

export const authRouter = Router();

authRouter.post('/register', authLimiter, validate(registerSchema), c.register);
authRouter.post('/login', authLimiter, validate(loginSchema), c.login);
authRouter.post('/refresh', c.refresh);
authRouter.post('/logout', c.logout);
authRouter.get('/me', requireAuth, c.me);
authRouter.post('/forgot-password', authLimiter, validate(forgotPasswordSchema), c.forgotPassword);
authRouter.post('/reset-password', authLimiter, validate(resetPasswordSchema), c.resetPassword);
authRouter.post('/change-password', requireAuth, validate(changePasswordSchema), c.changePassword);