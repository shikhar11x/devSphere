import { Link } from 'react-router-dom';
import { buttonClass } from '@/components/ui/Button';

export default function NotFoundPage() {
  return (
    <div className="grid min-h-dvh place-items-center px-4 text-center">
      <div>
        <p className="font-mono text-sm text-primary">404</p>
        <h1 className="mt-2 text-2xl font-semibold tracking-tight">Page not found</h1>
        <p className="mt-1 text-sm text-muted">That page doesn't exist or has moved.</p>
        <Link to="/" className={buttonClass('secondary', 'md', 'mt-6')}>
          Back home
        </Link>
      </div>
    </div>
  );
}