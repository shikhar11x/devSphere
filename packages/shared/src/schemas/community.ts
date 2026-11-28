import { z } from 'zod';
import { slugTag } from '../constants/post';
import { RESERVED_COMMUNITY_SLUGS } from '../constants/community';
import { usernameSchema } from './auth';

export const communitySlugSchema = z
  .string()
  .trim()
  .toLowerCase()
  .min(3, 'Address must be at least 3 characters')
  .max(30, 'Address must be at most 30 characters')
  .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, 'Use lowercase letters, numbers and single hyphens')
  .refine((s) => !RESERVED_COMMUNITY_SLUGS.includes(s), 'This address is reserved');

const tag = z.string().trim().transform(slugTag).pipe(z.string().min(1).max(30));
const tags = z.array(tag).max(5, 'Up to 5 tags').transform((a) => [...new Set(a)]);
const rules = z.array(z.string().trim().min(1).max(200)).max(10, 'Up to 10 rules');
const description = z.string().trim().min(10, 'Describe the community in at least 10 characters').max(500);

export const createCommunitySchema = z
  .object({
    name: z.string().trim().min(3, 'Name is too short').max(50),
    slug: communitySlugSchema,
    description,
    rules: rules.default([]),
    tags: tags.default([]),
  })
  .strict();

export const updateCommunitySchema = z.object({ description, rules, tags }).partial().strict();

export const communitiesQuerySchema = z.object({
  q: z.string().trim().max(50).optional(),
  cursor: z.string().max(200).optional(),
  limit: z.coerce.number().int().min(1).max(50).default(20),
});

const slugParam = z.string().trim().toLowerCase().min(1).max(30);
export const slugParamSchema = z.object({ slug: slugParam });
export const modParamSchema = z.object({ slug: slugParam, username: z.string().trim().toLowerCase().min(1).max(30) });
export const moderatorSchema = z.object({ username: usernameSchema }).strict();

export type CreateCommunityInput = z.infer<typeof createCommunitySchema>;
export type UpdateCommunityInput = z.infer<typeof updateCommunitySchema>;
export type CommunitiesQuery = z.infer<typeof communitiesQuerySchema>;