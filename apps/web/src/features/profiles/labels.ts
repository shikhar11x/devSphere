import type { ExperienceLevel, ProfileType } from '@devsphere/shared';

export const PROFILE_TYPE_LABELS: Record<ProfileType, string> = {
  student: 'Student',
  fresher: 'Fresher',
  developer: 'Developer',
  engineer: 'Experienced engineer',
  freelancer: 'Freelancer',
  founder: 'Founder',
  recruiter: 'Recruiter',
};

export const PROFILE_TYPE_HINTS: Partial<Record<ProfileType, string>> = {
  student: 'Learning and building projects',
  fresher: 'Starting a career in software',
  developer: 'Building software professionally',
  engineer: 'Years of production experience',
  freelancer: 'Taking on client projects',
  founder: 'Building a product or company',
};

export const EXPERIENCE_LABELS: Record<ExperienceLevel, string> = {
  beginner: 'Beginner',
  junior: 'Junior',
  mid: 'Mid-level',
  senior: 'Senior',
  lead: 'Lead / Principal',
};

export const LINK_LABELS: Record<string, string> = {
  github: 'GitHub',
  website: 'Website',
  linkedin: 'LinkedIn',
  twitter: 'X / Twitter',
};