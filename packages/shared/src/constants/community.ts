export const COMMUNITY_ROLES = ['member', 'moderator', 'owner'] as const;
export type CommunityRole = (typeof COMMUNITY_ROLES)[number];

export const RESERVED_COMMUNITY_SLUGS = ['new', 'mine', 'create', 'explore', 'all', 'admin', 'api'];

export const NOTIFICATION_TYPES = ['follow', 'comment_on_post', 'reply_to_comment'] as const;
export type NotificationType = (typeof NOTIFICATION_TYPES)[number];