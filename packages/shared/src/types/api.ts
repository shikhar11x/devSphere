import type { CollaborationKey, ExperienceLevel, ProfileType } from '../constants/profile';

export interface AuthUser {
  id: string;
  email: string;
  role: 'user' | 'recruiter' | 'admin';
  emailVerified: boolean;
  username: string;
  displayName: string;
  avatarUrl: string | null;
  onboardingCompleted: boolean;
}

/** Shape returned by the profiles API. Owner-only fields are present only for your own profile. */
export interface ProfileView {
  username: string;
  displayName: string;
  avatarUrl: string | null;
  headline: string;
  bio: string;
  profileType: ProfileType | null;
  experienceLevel: ExperienceLevel | null;
  location: string | null;
  skills: { name: string; source: 'self_declared' }[];
  interests: string[];
  collaboration: Partial<Record<CollaborationKey, boolean>>;
  links: { github?: string; website?: string; linkedin?: string; twitter?: string };
  counts: { followers: number; following: number; posts: number };
  createdAt: string;
  viewer: { isSelf: boolean; isFollowing: boolean };
  privacy?: { showLocation: boolean; showActivity: boolean; searchable: boolean };
  onboardingStep?: number;
  onboardingCompleted?: boolean;
}

export interface ApiSuccess<T> {
  success: true;
  data: T;
  meta?: { nextCursor?: string | null; hasMore?: boolean };
}

export interface ApiFailure {
  success: false;
  error: { code: string; message: string; details?: unknown };
}

export type ApiResponse<T> = ApiSuccess<T> | ApiFailure;