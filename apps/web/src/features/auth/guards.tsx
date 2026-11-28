import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { ErrorState } from '@/components/feedback/ErrorState';
import { FullPageSpinner } from '@/components/feedback/FullPageSpinner';
import { useMe } from './hooks';

function useGuardState() {
  const { data: user, isLoading, isError, refetch } = useMe();
  return { user, isLoading, isError, refetch };
}

export function RequireAuth() {
  const { user, isLoading, isError, refetch } = useGuardState();
  const location = useLocation();

  if (isLoading) return <FullPageSpinner />;
  if (isError) {
    return <ErrorState title="Can't reach DevSphere" message="The server isn't responding. Check your connection and try again." onRetry={() => refetch()} />;
  }
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  return <Outlet />;
}

/** Signed-in users who haven't finished onboarding are sent there first. */
export function RequireOnboarded() {
  const { data: user } = useMe();
  if (user && !user.onboardingCompleted) return <Navigate to="/onboarding" replace />;
  return <Outlet />;
}

/** Login/register pages: signed-in users are sent on to where they were headed. */
export function PublicOnly() {
  const { user, isLoading } = useGuardState();
  const location = useLocation();
  if (isLoading) return <FullPageSpinner />;
  if (user) {
    const from = (location.state as { from?: string } | null)?.from ?? '/app';
    return <Navigate to={from} replace />;
  }
  return <Outlet />;
}