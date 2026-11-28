import { TriangleAlert } from 'lucide-react';
import { Button } from '@/components/ui/Button';

interface Props {
  title?: string;
  message: string;
  onRetry?: () => void;
}

export function ErrorState({ title = 'Something went wrong', message, onRetry }: Props) {
  return (
    <div className="grid min-h-dvh place-items-center px-4">
      <div className="max-w-sm text-center">
        <TriangleAlert className="mx-auto size-8 text-warning" aria-hidden />
        <h1 className="mt-4 text-lg font-semibold">{title}</h1>
        <p className="mt-1 text-sm text-muted">{message}</p>
        {onRetry && (
          <Button variant="secondary" className="mt-5" onClick={onRetry}>
            Try again
          </Button>
        )}
      </div>
    </div>
  );
}