import { Schema, model } from 'mongoose';

const commentSchema = new Schema(
  {
    postId: { type: Schema.Types.ObjectId, ref: 'Post', required: true },
    authorId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    parentId: { type: Schema.Types.ObjectId, ref: 'Comment', default: null },
    // Materialised path of ancestor ids: "rootId.childId.grandchildId".
    // ObjectIds sort chronologically, so sorting by path gives a depth-first, oldest-first thread.
    path: { type: String, required: true },
    depth: { type: Number, default: 0 },
    body: { type: String, default: '', maxlength: 3000 },
    score: { type: Number, default: 0 },
    upvotes: { type: Number, default: 0 },
    downvotes: { type: Number, default: 0 },
    editedAt: Date,
    deletedAt: { type: Date, default: null },
  },
  { timestamps: true },
);
commentSchema.index({ postId: 1, path: 1 });
export const Comment = model('Comment', commentSchema);