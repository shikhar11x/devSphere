import type { CommunityRole, NotificationType } from '../constants/community';
import type { CollaborationKey, ExperienceLevel, ProfileType } from '../constants/profile';
import type { PostType } from '../constants/post';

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

export interface PostView {
  id: string;
  type: PostType;
  title: string;
  body: string;
  bodyTruncated: boolean;
  tags: string[];
  repoUrl: string | null;
  community: { slug: string; name: string } | null;
  author: { username: string; displayName: string; avatarUrl: string | null; headline: string } | null;
  score: number;
  commentCount: number;
  createdAt: string;
  editedAt: string | null;
  viewer: { vote: number; bookmarked: boolean; isAuthor: boolean };
}

export interface CommentView {
  id: string;
  postId: string;
  parentId: string | null;
  depth: number;
  body: string;
  deleted: boolean;
  author: { username: string; displayName: string; avatarUrl: string | null } | null;
  score: number;
  createdAt: string;
  editedAt: string | null;
  viewer: { vote: number; isAuthor: boolean };
}

export interface CommunityView {
  slug: string;
  name: string;
  description: string;
  rules: string[];
  tags: string[];
  memberCount: number;
  createdAt: string;
  viewer: { role: CommunityRole | null };
}

export interface CommunityMemberView {
  username: string;
  displayName: string;
  avatarUrl: string | null;
  headline: string;
  role: CommunityRole;
}

export interface NotificationView {
  id: string;
  type: NotificationType;
  actor: { username: string; displayName: string; avatarUrl: string | null } | null;
  post: { id: string; title: string } | null;
  read: boolean;
  createdAt: string;
}