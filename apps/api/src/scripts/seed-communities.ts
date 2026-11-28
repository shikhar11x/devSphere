import mongoose from 'mongoose';
import { env } from '../config/env';
import { User } from '../modules/auth/auth.models';
import { Community, CommunityMember } from '../modules/communities/communities.models';

const DEFAULTS = [
  ['flutter', 'Flutter Developers', 'Build beautiful cross-platform apps with Flutter and Dart.', ['flutter', 'dart']],
  ['react-nextjs', 'React & Next.js', 'Components, hooks, routing and server rendering with React and Next.js.', ['react', 'next.js']],
  ['mern-stack', 'MERN Stack', 'MongoDB, Express, React and Node.js, from first app to production.', ['mongodb', 'express', 'react', 'node.js']],
  ['java-spring-boot', 'Java & Spring Boot', 'Backend development with Java and the Spring ecosystem.', ['java', 'spring-boot']],
  ['python', 'Python Developers', 'Scripts, web backends, automation and data work in Python.', ['python']],
  ['ai-ml', 'AI / Machine Learning', 'Models, tooling and applied AI projects.', ['ai', 'machine-learning']],
  ['data-science', 'Data Science', 'Analysis, visualisation and statistics.', ['data-science', 'sql']],
  ['devops-cloud', 'DevOps & Cloud', 'CI/CD, containers, infrastructure and cloud platforms.', ['docker', 'kubernetes', 'aws']],
  ['cybersecurity', 'Cybersecurity', 'Defensive security, secure coding and learning resources.', ['security']],
  ['open-source', 'Open Source', 'Find projects, share contributions and learn how to contribute.', ['open-source', 'git']],
  ['ui-ux-design', 'UI/UX Design', 'Interface design, usability and design systems for developers.', ['design', 'figma']],
  ['hackathons', 'Hackathons', 'Teams, ideas and lessons from building under a deadline.', ['hackathon']],
  ['indie-hackers', 'Indie Hackers', 'Building and launching small products and SaaS.', ['saas', 'startups']],
] as const;

const RULES = ['Be respectful and constructive.', 'Stay on topic and avoid spam.', 'Share your own work honestly.'];

async function main() {
  const email = process.argv[2]?.toLowerCase();
  if (!email) {
    console.error('Usage: npm run seed:communities -w apps/api -- <owner-email>');
    process.exit(1);
  }
  await mongoose.connect(env.MONGODB_URI);
  const owner = await User.findOne({ email });
  if (!owner) {
    console.error(`No user with email ${email}`);
    process.exit(1);
  }

  for (const [slug, name, description, tags] of DEFAULTS) {
    if (await Community.exists({ slug })) {
      console.log(`skip    ${slug} (exists)`);
      continue;
    }
    const c = await Community.create({ slug, name, description, tags, rules: RULES, createdBy: owner._id, memberCount: 1 });
    await CommunityMember.create({ communityId: c._id, userId: owner._id, role: 'owner' });
    console.log(`created ${slug}`);
  }
  await mongoose.disconnect();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});