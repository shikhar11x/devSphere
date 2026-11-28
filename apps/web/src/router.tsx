import { createBrowserRouter } from 'react-router-dom';
import { ComingSoon } from '@/components/feedback/ComingSoon';
import ForgotPasswordPage from '@/features/auth/ForgotPasswordPage';
import { PublicOnly, RequireAuth, RequireOnboarded } from '@/features/auth/guards';
import LoginPage from '@/features/auth/LoginPage';
import RegisterPage from '@/features/auth/RegisterPage';
import ResetPasswordPage from '@/features/auth/ResetPasswordPage';
import CommunitiesPage from '@/features/communities/CommunitiesPage';
import CommunityPage from '@/features/communities/CommunityPage';
import CreateCommunityPage from '@/features/communities/CreateCommunityPage';
import NotificationsPage from '@/features/notifications/NotificationsPage';
import OnboardingPage from '@/features/onboarding/OnboardingPage';
import BookmarksPage from '@/features/posts/BookmarksPage';
import ComposePage from '@/features/posts/ComposePage';
import FeedPage from '@/features/posts/FeedPage';
import PostDetailPage from '@/features/posts/PostDetailPage';
import EditProfilePage from '@/features/profiles/EditProfilePage';
import { ProfileRoute } from '@/features/profiles/ProfilePage';
import SettingsPage from '@/features/settings/SettingsPage';
import { AppShell } from '@/features/shell/AppShell';
import NotFoundPage from '@/pages/NotFoundPage';
import LandingPage from '@/pages/public/LandingPage';

const soon = (path: string, title: string, phase: string, description: string) => ({
  path,
  element: <ComingSoon title={title} phase={phase} description={description} />,
});

export const router = createBrowserRouter([
  { path: '/', element: <LandingPage /> },
  {
    element: <PublicOnly />,
    children: [
      { path: '/login', element: <LoginPage /> },
      { path: '/register', element: <RegisterPage /> },
      { path: '/forgot-password', element: <ForgotPasswordPage /> },
    ],
  },
  { path: '/reset-password', element: <ResetPasswordPage /> },
  {
    element: <RequireAuth />,
    children: [
      { path: '/onboarding', element: <OnboardingPage /> },
      {
        element: <RequireOnboarded />,
        children: [
          {
            path: '/app',
            element: <AppShell />,
            children: [
              { index: true, element: <FeedPage /> },
              { path: 'new', element: <ComposePage /> },
              { path: 'post/:id', element: <PostDetailPage /> },
              { path: 'saved', element: <BookmarksPage /> },
              { path: 'profile/edit', element: <EditProfilePage /> },
              { path: 'communities', element: <CommunitiesPage /> },
              { path: 'communities/new', element: <CreateCommunityPage /> },
              { path: 'communities/:slug', element: <CommunityPage /> },
              { path: 'notifications', element: <NotificationsPage /> },
              { path: 'settings', element: <SettingsPage /> },
              soon('explore', 'Explore Developers', 'Phase 3', 'Discover developers by skills, availability and what they are building.'),
              soon('collaborations', 'Collaborations', 'Phase 3', 'Find teammates and build real projects together.'),
              soon('messages', 'Messages', 'Phase 3', 'Real-time conversations and project group chats.'),
              soon('github', 'GitHub Projects', 'Phase 2', 'Connect GitHub to showcase repositories and activity.'),
              soon('skills', 'Skill Verification', 'Phase 4', 'Assessments and evidence-backed skill badges.'),
              soon('build-in-public', 'Build in Public', 'Phase 5', 'Challenges, streaks and daily progress updates.'),
            ],
          },
        ],
      },
    ],
  },
  // Public profiles live at /@username. Static routes above win over this dynamic one.
  { path: '/:handle', element: <ProfileRoute /> },
  { path: '*', element: <NotFoundPage /> },
]);