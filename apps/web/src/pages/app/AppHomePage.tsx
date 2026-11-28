import { Link } from 'react-router-dom';
import { buttonClass } from '@/components/ui/Button';
import { useMe } from '@/features/auth/hooks';

export default function AppHomePage() {
  const { data: user } = useMe();
  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <h1 className="text-xl font-semibold tracking-tight">Welcome, {user?.displayName}</h1>
      <div className="rounded-lg border border-line bg-surface p-5">
        <p className="text-sm font-medium">Your feed isn't built yet</p>
        <p className="mt-1 text-sm text-muted">
          Posts, comments and communities are next. Your account, session and profile are real and working.
        </p>
        <div className="mt-4 flex gap-2">
          <Link to={`/@${user?.username}`} className={buttonClass('secondary', 'sm')}>
            View my profile
          </Link>
          <Link to="/app/profile/edit" className={buttonClass('ghost', 'sm')}>
            Edit profile
          </Link>
        </div>
      </div>
    </div>
  );
}