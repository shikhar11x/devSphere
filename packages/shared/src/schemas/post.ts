import { z } from 'zod';
import { FEED_TABS, POST_TYPES, REPORT_REASONS, slugTag } from '../constants/post';
import { httpUrl } from './profile';
import { communitySlugSchema } from './community';

const tag = z.string().trim().transform(slugTag).pipe(z.string().min(1, 'Tag cannot be empty').max(30));
const tags = z
  .array(tag)
  .max(5, 'Up to 5 tags')
  .transform((a) => [...new Set(a)]);

const title = z.string().trim().min(3, 'Title is too short').max(150);
const body = z.string().trim().max(10000, 'Post is too long');
const objectId = z.string().regex(/^[a-f\d]{24}$/i, 'Invalid id');

export const idParamSchema = z.object({ id: objectId });

export const createPostSchema = z
  .object({
    type: z.enum(POST_TYPES),
    title,
    body: body.default(''),
    tags: tags.default([]),
    repoUrl: httpUrl.optional(),
    communitySlug: communitySlugSchema.optional(),
  })
  .strict();

// The post type can't change after creation
export const updatePostSchema = z.object({ title, body, tags, repoUrl: httpUrl }).partial().strict();

export const voteSchema = z.object({ value: z.union([z.literal(1), z.literal(-1), z.literal(0)]) }).strict();

export const feedQuerySchema = z.object({
  tab: z.enum(FEED_TABS).default('for-you'),
  cursor: z.string().max(200).optional(),
  limit: z.coerce.number().int().min(1).max(50).default(20),
});

export const createCommentSchema = z
  .object({ body: z.string().trim().min(1, 'Write something first').max(3000), parentId: objectId.optional() })
  .strict();

export const updateCommentSchema = z.object({ body: z.string().trim().min(1).max(3000) }).strict();

export const commentsQuerySchema = z.object({
  cursor: z.string().regex(/^[a-f\d]{24}(\.[a-f\d]{24}){0,3}$/, 'Invalid cursor').optional(),
  limit: z.coerce.number().int().min(1).max(50).default(30),
});

export const reportSchema = z
  .object({ reason: z.enum(REPORT_REASONS), details: z.string().trim().max(500).optional() })
  .strict();

export type CreatePostInput = z.infer<typeof createPostSchema>;
export type UpdatePostInput = z.infer<typeof updatePostSchema>;
export type FeedQuery = z.infer<typeof feedQuerySchema>;
export type CreateCommentInput = z.infer<typeof createCommentSchema>;
export type CommentsQuery = z.infer<typeof commentsQuerySchema>;
export type ReportInput = z.infer<typeof reportSchema>;