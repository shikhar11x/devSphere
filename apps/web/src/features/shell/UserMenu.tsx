import { Bookmark, ChevronDown, LogOut, Pencil, User } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Avatar } from '@/components/ui/Avatar';
import { useLogout, useMe } from '@/features/auth/hooks';

const itemClass = 'flex w-full items-center gap-2 rounded-sm px-2.5 py-2 text-sm text-muted hover:bg-elevated hover:text-fg';

export function UserMenu() {
  const { data: user } = useMe();
  const logout = useLogout();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  if (!user) return null;

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="menu"
        aria-expanded={open}
        className="flex items-center gap-1.5 rounded-full p-0.5 pr-2 hover:bg-elevated"
      >
        <Avatar name={user.displayName} src={user.avatarUrl} className="size-8 text-xs" />
        <ChevronDown className="size-3.5 text-muted" aria-hidden />
        <span className="sr-only">Account menu</span>
      </button>

      {open && (
        <div role="menu" className="absolute right-0 top-full z-40 mt-2 w-56 rounded-md border border-line bg-surface p-1.5 shadow-xl shadow-black/40">
          <div className="px-2.5 py-2">
            <p className="truncate text-sm font-medium">{user.displayName}</p>
            <p className="truncate font-mono text-xs text-muted">@{user.username}</p>
          </div>
          <div className="my-1 h-px bg-line" />
          <Link role="menuitem" to={`/@${user.username}`} onClick={() => setOpen(false)} className={itemClass}>
            <User className="size-4" aria-hidden /> View profile
          </Link>
          <Link role="menuitem" to="/app/saved" onClick={() => setOpen(false)} className={itemClass}>
            <Bookmark className="size-4" aria-hidden /> Saved posts
          </Link>
          <Link role="menuitem" to="/app/profile/edit" onClick={() => setOpen(false)} className={itemClass}>
            <Pencil className="size-4" aria-hidden /> Edit profile
          </Link>
          <button
            role="menuitem"
            type="button"
            disabled={logout.isPending}
            onClick={() => logout.mutate(undefined, { onSettled: () => navigate('/', { replace: true }) })}
            className={itemClass}
          >
            <LogOut className="size-4" aria-hidden /> Sign out
          </button>
        </div>
      )}
    </div>
  );
}