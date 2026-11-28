import { Bell } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useUnreadCount } from './hooks';

export function NotificationBell() {
  const { data: count = 0 } = useUnreadCount();
  return (
    <Link
      to="/app/notifications"
      aria-label={count ? `Notifications, ${count} unread` : 'Notifications'}
      className="relative grid size-9 place-items-center rounded-md text-muted transition-colors hover:bg-elevated hover:text-fg"
    >
      <Bell className="size-[18px]" aria-hidden />
      {count > 0 && (
        <span className="absolute right-0.5 top-0.5 grid min-w-4 place-items-center rounded-full bg-primary px-1 text-[10px] font-medium leading-4 text-white">
          {count > 99 ? '99+' : count}
        </span>
      )}
    </Link>
  );
}