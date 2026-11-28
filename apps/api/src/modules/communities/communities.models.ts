import { Schema, model } from 'mongoose';
import { COMMUNITY_ROLES } from '@devsphere/shared';

const communitySchema = new Schema(
  {
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    name: { type: String, required: true, trim: true, maxlength: 50 },
    description: { type: String, required: true, maxlength: 500 },
    rules: [{ type: String }],
    tags: [{ type: String }],
    memberCount: { type: Number, default: 0 },
    createdBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    deletedAt: { type: Date, default: null },
  },
  { timestamps: true },
);
communitySchema.index({ memberCount: -1, _id: -1 });
export const Community = model('Community', communitySchema);

const memberSchema = new Schema(
  {
    communityId: { type: Schema.Types.ObjectId, ref: 'Community', required: true },
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    role: { type: String, enum: COMMUNITY_ROLES, default: 'member' },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);
memberSchema.index({ communityId: 1, userId: 1 }, { unique: true });
memberSchema.index({ userId: 1 });
memberSchema.index({ communityId: 1, _id: 1 });
export const CommunityMember = model('CommunityMember', memberSchema);