import {
  BadgeCheck, Bell, Compass, FolderKanban, Github, Hammer, Home, MessageSquare, Settings, User, Users,
  type LucideIcon,
} from 'lucide-react';

export interface NavItem {
  key: string;
  label: string;
  icon: LucideIcon;
  to: string;
  end?: boolean;
}

export const buildNav = (username: string): NavItem[] => [
  { key: 'home', label: 'Home', icon: Home, to: '/app', end: true },
  { key: 'explore', label: 'Explore Developers', icon: Compass, to: '/app/explore' },
  { key: 'communities', label: 'Communities', icon: Users, to: '/app/communities' },
  { key: 'collaborations', label: 'Collaborations', icon: FolderKanban, to: '/app/collaborations' },
  { key: 'messages', label: 'Messages', icon: MessageSquare, to: '/app/messages' },
  { key: 'github', label: 'GitHub Projects', icon: Github, to: '/app/github' },
  { key: 'skills', label: 'Skill Verification', icon: BadgeCheck, to: '/app/skills' },
  { key: 'build', label: 'Build in Public', icon: Hammer, to: '/app/build-in-public' },
  { key: 'notifications', label: 'Notifications', icon: Bell, to: '/app/notifications' },
  { key: 'profile', label: 'My Profile', icon: User, to: `/@${username}` },
  { key: 'settings', label: 'Settings', icon: Settings, to: '/app/settings' },
];