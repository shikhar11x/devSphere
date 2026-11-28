import { BadgeCheck, Hammer, Users } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Logo } from '@/components/brand/Logo';
import { buttonClass } from '@/components/ui/Button';
import { useMe } from '@/features/auth/hooks';

const questions = [
  {
    icon: Hammer,
    title: 'What are you building?',
    body: 'Share projects and build-in-public updates, so people see work in progress and not just a résumé.',
  },
  {
    icon: Users,
    title: 'Who can you build with?',
    body: 'Find teammates with complementary skills, join technology communities and start projects together.',
  },
  {
    icon: BadgeCheck,
    title: 'What can you actually build?',
    body: 'Back your skills with evidence: GitHub activity and assessments, kept separate from self-declared claims.',
  },
];

const roadmap = [
  { label: 'Building now', items: ['Accounts and developer profiles', 'Follow system', 'Home feed and posts', 'Tech communities'] },
  { label: 'Next', items: ['GitHub connection and repository showcase', 'AI building summaries you approve before they go public'] },
  { label: 'Later', items: ['Collaboration hub and messaging', 'Skill verification', 'Build-in-public challenges', 'Recruiter tools'] },
];

export default function LandingPage() {
  const { data: user } = useMe();

  return (
    <div className="min-h-dvh">
      <header className="relative z-10 mx-auto flex h-16 max-w-5xl items-center justify-between px-4">
        <Link to="/" aria-label="DevSphere home">
          <Logo />
        </Link>
        <nav className="flex items-center gap-2">
          {user ? (
            <Link to="/app" className={buttonClass('primary', 'sm')}>
              Open DevSphere
            </Link>
          ) : (
            <>
              <Link to="/login" className={buttonClass('ghost', 'sm')}>
                Sign in
              </Link>
              <Link to="/register" className={buttonClass('primary', 'sm')}>
                Get started
              </Link>
            </>
          )}
        </nav>
      </header>

      <main>
        <section className="relative px-4 pb-20 pt-16 sm:pt-24">
          <div className="hero-glow pointer-events-none absolute inset-x-0 top-0 h-[28rem]" aria-hidden />
          <div className="relative mx-auto max-w-3xl text-center">
            <p className="inline-flex items-center rounded-full border border-line bg-surface px-3 py-1 text-xs text-muted">
              Early access · built in the open
            </p>
            <h1 className="mt-6 text-4xl font-bold leading-[1.1] tracking-tight sm:text-6xl">
              The network for <span className="text-gradient">developers who build.</span>
            </h1>
            <p className="mx-auto mt-5 max-w-xl text-base text-muted sm:text-lg">
              Showcase what you're building, find people to build with, and back your skills with real evidence.
            </p>
            <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
              <Link to={user ? '/app' : '/register'} className={buttonClass('primary', 'lg', 'w-full sm:w-auto')}>
                {user ? 'Open DevSphere' : 'Create your account'}
              </Link>
              {!user && (
                <Link to="/login" className={buttonClass('secondary', 'lg', 'w-full sm:w-auto')}>
                  Sign in
                </Link>
              )}
            </div>
            <p className="mt-8 font-mono text-xs tracking-[0.25em] text-muted">BUILD · CONNECT · COLLABORATE</p>
          </div>
        </section>

        <section className="mx-auto max-w-5xl px-4 pb-20">
          <div className="grid gap-4 md:grid-cols-3">
            {questions.map(({ icon: Icon, title, body }) => (
              <article key={title} className="rounded-lg border border-line bg-surface p-5">
                <div className="grid size-9 place-items-center rounded-md bg-primary/10 text-primary">
                  <Icon className="size-[18px]" aria-hidden />
                </div>
                <h2 className="mt-4 text-base font-semibold">{title}</h2>
                <p className="mt-1.5 text-sm leading-relaxed text-muted">{body}</p>
              </article>
            ))}
          </div>
        </section>

        <section className="mx-auto max-w-5xl px-4 pb-24">
          <h2 className="text-xl font-semibold tracking-tight">Where we are</h2>
          <p className="mt-1 text-sm text-muted">DevSphere is being built in phases. Here is what to expect, in order.</p>
          <div className="mt-6 grid gap-4 md:grid-cols-3">
            {roadmap.map(({ label, items }) => (
              <div key={label} className="rounded-lg border border-line bg-surface p-5">
                <h3 className="font-mono text-xs uppercase tracking-widest text-primary">{label}</h3>
                <ul className="mt-3 space-y-2 text-sm text-muted">
                  {items.map((i) => (
                    <li key={i}>{i}</li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </section>
      </main>

      <footer className="border-t border-line">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-6 text-xs text-muted">
          <Logo className="opacity-80" />
          <span>© {new Date().getFullYear()} DevSphere</span>
        </div>
      </footer>
    </div>
  );
}