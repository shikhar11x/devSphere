export const POST_TYPES = [
  'discussion', 'question', 'showcase', 'open_source',
  'learning', 'collaboration', 'achievement', 'build_in_public',
] as const;
export type PostType = (typeof POST_TYPES)[number];

/** Posts shown in the "Projects" feed tab */
export const PROJECT_POST_TYPES: PostType[] = ['showcase', 'open_source', 'collaboration', 'build_in_public'];

export const FEED_TABS = ['for-you', 'following', 'trending', 'latest', 'projects', 'questions'] as const;
export type FeedTab = (typeof FEED_TABS)[number];

export const REPORT_REASONS = ['spam', 'harassment', 'misinformation', 'off_topic', 'other'] as const;
export type ReportReason = (typeof REPORT_REASONS)[number];

/** Replies nest this deep; deeper replies are flattened to the last level */
export const MAX_COMMENT_DEPTH = 4;

/** "React Native" -> "react-native", "C++" -> "c++", "Node.js" -> "node.js" */
export const slugTag = (s: string) =>
  s
    .toLowerCase()
    .replace(/[^a-z0-9.+#]+/g, '-')
    .replace(/^-+|-+$/g, '');