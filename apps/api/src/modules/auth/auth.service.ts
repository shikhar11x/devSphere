import argon2 from 'argon2';
import type {
  AuthUser, ChangePasswordInput, LoginInput, RegisterInput, ResetPasswordInput,
} from '@devsphere/shared';
import { env } from '../../config/env';
import { AppError, unauthorized } from '../../lib/errors';
import { randomToken, sha256, signAccessToken } from '../../lib/tokens';
import { emailProvider } from '../../providers/email';
import { PasswordReset, Profile, Session, User } from './auth.models';

type Meta = { userAgent?: string; ip?: string };

// Used so "unknown email" takes about as long as "wrong password" (timing attack defence)
const DUMMY_HASH = await argon2.hash('dummy-password-for-timing-equalisation');

async function createSession(
  user: { id: string; role: 'user' | 'recruiter' | 'admin' },
  meta: Meta,
  familyId = randomToken(),
) {
  const refreshToken = randomToken();
  const session = await Session.create({
    userId: user.id,
    tokenHash: sha256(refreshToken),
    familyId,
    userAgent: meta.userAgent?.slice(0, 200),
    ip: meta.ip,
    expiresAt: new Date(Date.now() + env.REFRESH_TOKEN_TTL_DAYS * 86_400_000),
  });
  const accessToken = signAccessToken({ sub: user.id, role: user.role, sid: session.id });
  return { accessToken, refreshToken, sessionId: session.id as string };
}

export async function toAuthUser(userId: string): Promise<AuthUser> {
  const [user, profile] = await Promise.all([User.findById(userId), Profile.findOne({ userId })]);
  if (!user || !profile) throw unauthorized();
  return {
    id: user.id,
    email: user.email,
    role: user.role as AuthUser['role'],
    emailVerified: !!user.emailVerifiedAt,
    username: profile.username,
    displayName: profile.displayName,
    avatarUrl: profile.avatarUrl ?? null,
    onboardingCompleted: !!profile.onboardingCompletedAt,
  };
}

export async function register(input: RegisterInput, meta: Meta) {
  const [emailTaken, usernameTaken] = await Promise.all([
    User.exists({ email: input.email }),
    Profile.exists({ username: input.username }),
  ]);
  if (emailTaken) throw new AppError(409, 'EMAIL_TAKEN', 'An account with this email already exists');
  if (usernameTaken) throw new AppError(409, 'USERNAME_TAKEN', 'That username is taken');

  const passwordHash = await argon2.hash(input.password); // argon2id by default
  const user = await User.create({ email: input.email, passwordHash });
  try {
    await Profile.create({ userId: user._id, username: input.username, displayName: input.displayName });
  } catch (e) {
    await User.deleteOne({ _id: user._id }); // keep user/profile consistent
    throw e;
  }
  const tokens = await createSession({ id: user.id, role: 'user' }, meta);
  return { user: await toAuthUser(user.id), ...tokens };
}

export async function login(input: LoginInput, meta: Meta) {
  const user = await User.findOne({ email: input.email }).select('+passwordHash');
  const valid = await argon2.verify(user?.passwordHash ?? DUMMY_HASH, input.password).catch(() => false);
  if (!user || !valid) throw new AppError(401, 'INVALID_CREDENTIALS', 'Incorrect email or password');
  if (user.status !== 'active') throw new AppError(403, 'ACCOUNT_DISABLED', 'This account is not active');

  user.lastLoginAt = new Date();
  await user.save();
  const tokens = await createSession({ id: user.id, role: user.role as any }, meta);
  return { user: await toAuthUser(user.id), ...tokens };
}

export async function refresh(rawToken: string | undefined, meta: Meta) {
  if (!rawToken) throw unauthorized('No session');
  const session = await Session.findOne({ tokenHash: sha256(rawToken) });
  if (!session) throw unauthorized('Invalid session');

  if (session.revokedAt) {
    // A rotated/revoked token was presented again: assume theft, kill the whole family.
    await Session.updateMany({ familyId: session.familyId, revokedAt: null }, { revokedAt: new Date() });
    throw unauthorized('Session no longer valid');
  }
  if (session.expiresAt < new Date()) throw unauthorized('Session expired');

  // Atomic claim: if two requests race with the same token, only one wins.
  const claimed = await Session.findOneAndUpdate(
    { _id: session._id, revokedAt: null },
    { revokedAt: new Date() },
  );
  if (!claimed) throw unauthorized('Session no longer valid');

  const user = await User.findById(session.userId);
  if (!user || user.status !== 'active') throw unauthorized('Account not available');

  const tokens = await createSession({ id: user.id, role: user.role as any }, meta, session.familyId);
  await Session.updateOne({ _id: session._id }, { replacedBy: tokens.sessionId });
  return tokens;
}

export async function logout(rawToken: string | undefined) {
  if (!rawToken) return;
  await Session.updateOne({ tokenHash: sha256(rawToken), revokedAt: null }, { revokedAt: new Date() });
}

export async function forgotPassword(email: string) {
  const user = await User.findOne({ email });
  if (!user) return; // caller always responds 200 so emails can't be enumerated
  const token = randomToken();
  await PasswordReset.create({
    userId: user._id,
    tokenHash: sha256(token),
    expiresAt: new Date(Date.now() + 30 * 60_000),
  });
  await emailProvider.send({
    to: user.email,
    subject: 'Reset your DevSphere password',
    text: `Reset link (valid for 30 minutes):\n${env.CLIENT_URL}/reset-password?token=${token}\n\nIf you did not request this, ignore this email.`,
  });
}

export async function resetPassword({ token, password }: ResetPasswordInput) {
  const reset = await PasswordReset.findOne({ tokenHash: sha256(token), usedAt: null });
  if (!reset || reset.expiresAt < new Date()) {
    throw new AppError(400, 'INVALID_RESET_TOKEN', 'This reset link is invalid or has expired');
  }
  const claimed = await PasswordReset.findOneAndUpdate({ _id: reset._id, usedAt: null }, { usedAt: new Date() });
  if (!claimed) throw new AppError(400, 'INVALID_RESET_TOKEN', 'This reset link is invalid or has expired');

  await User.updateOne({ _id: reset.userId }, { passwordHash: await argon2.hash(password) });
  await Session.updateMany({ userId: reset.userId, revokedAt: null }, { revokedAt: new Date() });
}

export async function changePassword(userId: string, currentSid: string, input: ChangePasswordInput) {
  const user = await User.findById(userId).select('+passwordHash');
  if (!user?.passwordHash || !(await argon2.verify(user.passwordHash, input.currentPassword))) {
    throw new AppError(400, 'WRONG_PASSWORD', 'Current password is incorrect');
  }
  user.passwordHash = await argon2.hash(input.newPassword);
  await user.save();
  // Sign out every other device, keep this one
  await Session.updateMany({ userId, _id: { $ne: currentSid }, revokedAt: null }, { revokedAt: new Date() });
}