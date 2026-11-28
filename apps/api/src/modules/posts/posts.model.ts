import { Schema, model } from 'mongoose';
import { POST_TYPES } from '@devsphere/shared';

const postSchema = new Schema(
  {
    authorId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    communityId: { type: Schema.Types.ObjectId, ref: 'Community', default: null },
    type: { type: String, enum: POST_TYPES, required: true },
    title: { type: String, required: true, trim: true, maxlength: 150 },
    body: { type: String, default: '', maxlength: 10000 },
    tags: [{ type: String }],
    repoUrl: { type: String, default: null },
    score: { type: Number, default: 0 },
    upvotes: { type: Number, default: 0 },
    downvotes: { type: Number, default: 0 },
    commentCount: { type: Number, default: 0 },
    hotScore: { type: Number, default: 0 },
    editedAt: Date,
    deletedAt: { type: Date, default: null },
  },
  { timestamps: true },
);
postSchema.index({ _id: -1 });
postSchema.index({ authorId: 1, _id: -1 });
postSchema.index({ communityId: 1, _id: -1 });
postSchema.index({ type: 1, _id: -1 });
postSchema.index({ tags: 1, _id: -1 });
postSchema.index({ hotScore: -1, _id: -1 });
export const Post = model('Post', postSchema);