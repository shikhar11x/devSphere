import { z } from 'zod';

export const RESERVED_USERNAMES = [
  'admin', 'api', 'root', 'support', 'devsphere', 'settings', 'login', 'register',
  'explore', 'communities', 'messages', 'notifications', 'me', 'about', 'help',
  'features', 'pricing', 'onboarding', 'recruiter',
];

const COMMON_PASSWORDS = ['password123', '1234567890', 'qwertyuiop', 'iloveyou123', 'admin12345'];

export const usernameSchema = z
  .string()
  .trim()
  .toLowerCase()
  .min(3, 'Username must be at least 3 characters')
  .max(30, 'Username must be at most 30 characters')
  .regex(/^[a-z0-9_]+$/, 'Use only lowercase letters, numbers and underscores')
  .refine((u) => !RESERVED_USERNAMES.includes(u), 'This username is reserved');

export const passwordSchema = z
  .string()
  .min(10, 'Password must be at least 10 characters')
  .max(128, 'Password must be at most 128 characters')
  .refine((p) => !COMMON_PASSWORDS.includes(p.toLowerCase()), 'That password is too common');

export const emailSchema = z.string().trim().toLowerCase().email('Enter a valid email');

export const registerSchema = z.object({
  email: emailSchema,
  password: passwordSchema,
  username: usernameSchema,
  displayName: z.string().trim().min(2, 'Name is too short').max(50),
});

export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, 'Password is required').max(128),
});

export const forgotPasswordSchema = z.object({ email: emailSchema });

export const resetPasswordSchema = z.object({
  token: z.string().min(20).max(200),
  password: passwordSchema,
});

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1).max(128),
  newPassword: passwordSchema,
});

export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
export type ForgotPasswordInput = z.infer<typeof forgotPasswordSchema>;
export type ResetPasswordInput = z.infer<typeof resetPasswordSchema>;
export type ChangePasswordInput = z.infer<typeof changePasswordSchema>;