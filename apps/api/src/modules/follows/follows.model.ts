import { Schema, model } from 'mongoose';

const followSchema = new Schema(
  {
    followerId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    followeeId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);
followSchema.index({ followerId: 1, followeeId: 1 }, { unique: true }); // one follow per pair
followSchema.index({ followeeId: 1, _id: -1 }); // "who follows X", newest first
followSchema.index({ followerId: 1, _id: -1 }); // "who does X follow", newest first
export const Follow = model('Follow', followSchema);