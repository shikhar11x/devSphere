import { z } from 'zod';
import { EXPERIENCE_LEVELS, ONBOARDING_STEPS, PROFILE_TYPES } from '../constants/profile';

// Only http(s) links. Plain z.string().url() would accept "javascript:..." URLs (XSS risk).
export const httpUrl = z
  .string()
  .trim()
  .max(200)
  .refine((v) => {
    try {
      const u = new URL(v);
      return u.protocol === 'https:' || u.protocol === 'http:';
    } catch {
      return false;
    }
  }, 'Enter a valid http(s) URL')
  .or(z.literal(''));

const tag = z.string().trim().min(1).max(40);

export const updateProfileSchema = z
  .object({
    displayName: z.string().trim().min(2).max(50),
    headline: z.string().trim().max(120),
    bio: z.string().trim().max(500),
    profileType: z.enum(PROFILE_TYPES),
    experienceLevel: z.enum(EXPERIENCE_LEVELS),
    location: z.string().trim().max(80),
    skills: z.array(tag).max(30),
    interests: z.array(tag).max(20),
    collaboration: z
      .object({
        lookingForTeammates: z.boolean(),
        lookingForCofounder: z.boolean(),
        openToOpenSource: z.boolean(),
        seekingInternships: z.boolean(),
        openToFreelance: z.boolean(),
        openToMentoring: z.boolean(),
      })
      .partial()
      .strict(),
    links: z
      .object({ github: httpUrl, website: httpUrl, linkedin: httpUrl, twitter: httpUrl })
      .partial()
      .strict(),
    privacy: z
      .object({ showLocation: z.boolean(), showActivity: z.boolean(), searchable: z.boolean() })
      .partial()
      .strict(),
  })
  .partial()
  .strict(); // unknown keys (e.g. "counts", "role") are rejected: no mass assignment

export const onboardingStepSchema = z.object({
  step: z.number().int().min(1).max(ONBOARDING_STEPS),
});

export const cursorQuerySchema = z.object({
  cursor: z.string().regex(/^[a-f\d]{24}$/i, 'Invalid cursor').optional(),
  limit: z.coerce.number().int().min(1).max(50).default(20),
});

export type UpdateProfileInput = z.infer<typeof updateProfileSchema>;
export type CursorQuery = z.infer<typeof cursorQuerySchema>;