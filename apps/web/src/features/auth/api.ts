import type { AuthUser, ForgotPasswordInput, LoginInput, RegisterInput, ResetPasswordInput } from '@devsphere/shared';
import { api } from '@/lib/apiClient';

export const authApi = {
  me: () => api.get<{ user: AuthUser }>('/auth/me'),
  login: (input: LoginInput) => api.post<{ user: AuthUser }>('/auth/login', input),
  register: (input: RegisterInput) => api.post<{ user: AuthUser }>('/auth/register', input),
  logout: () => api.post<{ loggedOut: boolean }>('/auth/logout'),
  forgot: (input: ForgotPasswordInput) => api.post<{ message: string }>('/auth/forgot-password', input),
  reset: (input: ResetPasswordInput) => api.post<{ message: string }>('/auth/reset-password', input),
};