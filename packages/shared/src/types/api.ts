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