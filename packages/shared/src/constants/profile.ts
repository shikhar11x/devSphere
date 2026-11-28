export const PROFILE_TYPES = [
  'student', 'fresher', 'developer', 'engineer', 'freelancer', 'founder', 'recruiter',
] as const;
export const EXPERIENCE_LEVELS = ['beginner', 'junior', 'mid', 'senior', 'lead'] as const;
export const ONBOARDING_STEPS = 6;

export type ProfileType = (typeof PROFILE_TYPES)[number];
export type ExperienceLevel = (typeof EXPERIENCE_LEVELS)[number];

export const COLLABORATION_OPTIONS = [
  { key: 'lookingForTeammates', label: 'Looking for teammates' },
  { key: 'lookingForCofounder', label: 'Looking for a co-founder' },
  { key: 'openToOpenSource', label: 'Open to open-source contributions' },
  { key: 'seekingInternships', label: 'Looking for internships' },
  { key: 'openToFreelance', label: 'Available for freelance work' },
  { key: 'openToMentoring', label: 'Open to mentoring' },
] as const;
export type CollaborationKey = (typeof COLLABORATION_OPTIONS)[number]['key'];

export const TECH_SUGGESTIONS = [
  'JavaScript', 'TypeScript', 'React', 'Next.js', 'Node.js', 'Express', 'MongoDB', 'PostgreSQL',
  'Python', 'Java', 'Spring Boot', 'Flutter', 'Dart', 'Kotlin', 'Swift', 'Go', 'Rust', 'C++',
  'Docker', 'Kubernetes', 'AWS', 'Git', 'SQL', 'REST APIs', 'GraphQL', 'Tailwind CSS', 'Figma',
  'Machine Learning',
] as const;

export const INTEREST_SUGGESTIONS = [
  'AI / ML', 'SaaS', 'Open Source', 'Web Development', 'Mobile Apps', 'DevOps', 'Cybersecurity',
  'Data Science', 'Hackathons', 'Game Development', 'UI/UX', 'Startups',
] as const;