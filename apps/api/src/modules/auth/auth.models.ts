import { EXPERIENCE_LEVELS, PROFILE_TYPES } from '@devsphere/shared';
import { Schema, model } from 'mongoose';

const userSchema = new Schema(
  {
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, select: false },
    emailVerifiedAt: Date,
    role: { type: String, enum: ['user', 'recruiter', 'admin'], default: 'user' },
    status: { type: String, enum: ['active', 'suspended', 'deleted'], default: 'active' },
    lastLoginAt: Date,
  },
  { timestamps: true },
);
export const User = model('User', userSchema);

const profileSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
    username: { type: String, required: true, unique: true, lowercase: true, trim: true },
    displayName: { type: String, required: true, trim: true },
    avatarUrl: { type: String, default: null },
    headline: { type: String, default: '', maxlength: 120 },
    bio: { type: String, default: '', maxlength: 500 },
    profileType: { type: String, enum: PROFILE_TYPES },
    experienceLevel: { type: String, enum: EXPERIENCE_LEVELS },
    location: { type: String, default: '', maxlength: 80 },
    // "source" exists now so GitHub/assessment evidence can be added later without a migration
    skills: [
      {
        _id: false,
        name: { type: String, required: true },
        source: { type: String, enum: ['self_declared'], default: 'self_declared' },
      },
    ],
    interests: [{ type: String }],
    collaboration: {
      lookingForTeammates: { type: Boolean, default: false },
      lookingForCofounder: { type: Boolean, default: false },
      openToOpenSource: { type: Boolean, default: false },
      seekingInternships: { type: Boolean, default: false },
      openToFreelance: { type: Boolean, default: false },
      openToMentoring: { type: Boolean, default: false },
    },
    links: {
      github: { type: String, default: '' },
      website: { type: String, default: '' },
      linkedin: { type: String, default: '' },
      twitter: { type: String, default: '' },
    },
    privacy: {
      showLocation: { type: Boolean, default: true },
      showActivity: { type: Boolean, default: true },
      searchable: { type: Boolean, default: true },
    },
    counts: {
      followers: { type: Number, default: 0 },
      following: { type: Number, default: 0 },
      posts: { type: Number, default: 0 },
    },
    onboardingStep: { type: Number, default: 0 },
    onboardingCompletedAt: Date,
  },
  { timestamps: true },
);
profileSchema.index({ 'skills.name': 1 });
export const Profile = model('Profile', profileSchema);

const sessionSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    tokenHash: { type: String, required: true, unique: true },
    familyId: { type: String, required: true, index: true },
    userAgent: String,
    ip: String,
    expiresAt: { type: Date, required: true },
    revokedAt: Date,
    replacedBy: Schema.Types.ObjectId,
  },
  { timestamps: true },
);
sessionSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 }); // auto-delete expired
export const Session = model('Session', sessionSchema);

const resetSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    tokenHash: { type: String, required: true, unique: true },
    expiresAt: { type: Date, required: true },
    usedAt: Date,
  },
  { timestamps: true },
);
resetSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });
export const PasswordReset = model('PasswordReset', resetSchema);