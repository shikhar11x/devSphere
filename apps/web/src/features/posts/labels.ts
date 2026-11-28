import type { FeedTab, PostType, ReportReason } from '@devsphere/shared';

export const POST_TYPE_LABELS: Record<PostType, string> = {
  discussion: 'Discussion',
  question: 'Question',
  showcase: 'Showcase',
  open_source: 'Open source',
  learning: 'Learning',
  collaboration: 'Collaboration',
  achievement: 'Achievement',
  build_in_public: 'Build in public',
};

export const POST_TYPE_HINTS: Record<PostType, string> = {
  discussion: 'Start a conversation',
  question: 'Ask the community',
  showcase: 'Show something you built',
  open_source: 'Share a contribution',
  learning: 'What you learned',
  collaboration: 'Find people to build with',
  achievement: 'Celebrate a milestone',
  build_in_public: 'Share progress as you build',
};

export const TAB_LABELS: Record<FeedTab, string> = {
  'for-you': 'For You',
  following: 'Following',
  trending: 'Trending',
  latest: 'Latest',
  projects: 'Projects',
  questions: 'Questions',
};

export const REPORT_REASON_LABELS: Record<ReportReason, string> = {
  spam: 'Spam',
  harassment: 'Harassment',
  misinformation: 'Misinformation',
  off_topic: 'Off topic',
  other: 'Other',
};