import { z } from 'zod';

export const markReadSchema = z
  .object({ ids: z.array(z.string().regex(/^[a-f\d]{24}$/i, 'Invalid id')).max(100).optional() })
  .strict();