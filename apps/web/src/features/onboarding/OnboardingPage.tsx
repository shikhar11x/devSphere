import { zodResolver } from '@hookform/resolvers/zod';
import { useState, type ReactNode } from 'react';
import { Controller, useForm, type FieldPath } from 'react-hook-form';
import { Navigate, useNavigate } from 'react-router-dom';
import {
  COLLABORATION_OPTIONS, EXPERIENCE_LEVELS, INTEREST_SUGGESTIONS, ONBOARDING_STEPS, PROFILE_TYPES,
  TECH_SUGGESTIONS, updateProfileSchema, type ProfileView, type UpdateProfileInput,
} from '@devsphere/shared';
import { Logo } from '@/components/brand/Logo';
import { ErrorState } from '@/components/feedback/ErrorState';
import { FullPageSpinner } from '@/components/feedback/FullPageSpinner';
import { Button } from '@/components/ui/Button';
import { Checkbox } from '@/components/ui/Checkbox';
import { FormField } from '@/components/ui/FormField';
import { Input } from '@/components/ui/Input';
import { TagInput } from '@/components/ui/TagInput';
import { Textarea } from '@/components/ui/Textarea';
import { FormAlert } from '@/features/auth/AuthLayout';
import { applyServerError } from '@/features/auth/formErrors';
import { useMe } from '@/features/auth/hooks';
import { useCompleteOnboarding, useMyProfile, useSaveOnboardingStep } from '@/features/profiles/hooks';
import { EXPERIENCE_LABELS, PROFILE_TYPE_HINTS, PROFILE_TYPE_LABELS } from '@/features/profiles/labels';
import { cn } from '@/lib/utils';

const TITLES = ['About you', 'Your role', 'Your skills', 'Your interests', 'How you collaborate', 'Connect GitHub'];

const STEP_FIELDS: Record<number, string[]> = {
  1: ['displayName', 'headline', 'bio', 'location'],
  2: ['profileType', 'experienceLevel'],
  3: ['skills'],
  4: ['interests'],
  5: ['collaboration'],
  6: ['links'],
};

function patchForStep(step: number, v: UpdateProfileInput): UpdateProfileInput {
  switch (step) {
    case 1: return { displayName: v.displayName, headline: v.headline, bio: v.bio, location: v.location };
    case 2: return { profileType: v.profileType, experienceLevel: v.experienceLevel };
    case 3: return { skills: v.skills };
    case 4: return { interests: v.interests };
    case 5: return { collaboration: v.collaboration };
    default: return { links: { github: v.links?.github ?? '' } };
  }
}

export default function OnboardingPage() {
  const { data: user } = useMe();
  const q = useMyProfile();

  if (user?.onboardingCompleted) return <Navigate to="/app" replace />;
  if (q.isLoading) return <FullPageSpinner />;
  if (q.isError || !q.data) {
    return <ErrorState message="We couldn't load your profile. Please try again." onRetry={() => q.refetch()} />;
  }
  return <OnboardingFlow profile={q.data} />;
}

function OptionGrid<T extends string>({
  legend, options, value, onChange,
}: {
  legend: string;
  options: { value: T; title: string; hint?: string }[];
  value?: T;
  onChange: (v: T) => void;
}) {
  return (
    <fieldset>
      <legend className="mb-2 text-[13px] font-medium">{legend}</legend>
      <div className="grid gap-2 sm:grid-cols-2">
        {options.map((o) => (
          <button
            key={o.value}
            type="button"
            aria-pressed={value === o.value}
            onClick={() => onChange(o.value)}
            className={cn(
              'rounded-md border p-3 text-left transition-colors',
              value === o.value ? 'border-primary bg-primary/10' : 'border-line bg-canvas hover:border-muted/40',
            )}
          >
            <span className="block text-sm font-medium">{o.title}</span>
            {o.hint && <span className="block text-xs text-muted">{o.hint}</span>}
          </button>
        ))}
      </div>
    </fieldset>
  );
}

function OnboardingFlow({ profile }: { profile: ProfileView }) {
  const navigate = useNavigate();
  const save = useSaveOnboardingStep();
  const complete = useCompleteOnboarding();
  // Resume where the user left off: onboardingStep = last completed step
  const [step, setStep] = useState(() => Math.min((profile.onboardingStep ?? 0) + 1, ONBOARDING_STEPS));
  const [formError, setFormError] = useState<string | null>(null);
  const [pickError, setPickError] = useState<string | null>(null);

  const form = useForm<UpdateProfileInput>({
    resolver: zodResolver(updateProfileSchema),
    mode: 'onTouched',
    defaultValues: {
      displayName: profile.displayName,
      headline: profile.headline,
      bio: profile.bio,
      location: profile.location ?? '',
      profileType: profile.profileType ?? undefined,
      experienceLevel: profile.experienceLevel ?? undefined,
      skills: profile.skills.map((s) => s.name),
      interests: profile.interests,
      collaboration: Object.fromEntries(COLLABORATION_OPTIONS.map((o) => [o.key, !!profile.collaboration[o.key]])),
      links: { github: profile.links.github ?? '' },
    },
  });
  const { register, control, watch, setValue, formState: { errors } } = form;
  const busy = save.isPending || complete.isPending;

  const next = async () => {
    setFormError(null);
    setPickError(null);
    const ok = await form.trigger(STEP_FIELDS[step] as unknown as FieldPath<UpdateProfileInput>[]);
    if (!ok) return;

    const v = form.getValues();
    if (step === 2 && (!v.profileType || !v.experienceLevel)) {
      return setPickError('Choose your role and experience level to continue.');
    }
    if (step === 3 && !v.skills?.length) return setPickError('Add at least one skill to continue.');

    try {
      await save.mutateAsync({ patch: patchForStep(step, v), step });
      if (step < ONBOARDING_STEPS) {
        setStep(step + 1);
      } else {
        await complete.mutateAsync();
        navigate('/app', { replace: true });
      }
    } catch (e) {
      setFormError(applyServerError(e, form.setError));
    }
  };

  let body: ReactNode;
  switch (step) {
    case 1:
      body = (
        <>
          <FormField label="Name" htmlFor="displayName" error={errors.displayName?.message}>
            <Input id="displayName" invalid={!!errors.displayName} {...register('displayName')} />
          </FormField>
          <FormField label="Headline" htmlFor="headline" error={errors.headline?.message} hint="e.g. “Flutter developer building a finance app”">
            <Input id="headline" maxLength={120} invalid={!!errors.headline} {...register('headline')} />
          </FormField>
          <FormField label="Short bio" htmlFor="bio" error={errors.bio?.message}>
            <Textarea id="bio" maxLength={500} {...register('bio')} />
          </FormField>
          <FormField label="Location" htmlFor="location" hint="Optional">
            <Input id="location" {...register('location')} />
          </FormField>
          <p className="text-xs text-muted">Profile photo upload isn't built yet. You'll get initials for now.</p>
        </>
      );
      break;
    case 2:
      body = (
        <>
          <OptionGrid
            legend="What best describes you?"
            options={PROFILE_TYPES.filter((t) => t !== 'recruiter').map((t) => ({
              value: t, title: PROFILE_TYPE_LABELS[t], hint: PROFILE_TYPE_HINTS[t],
            }))}
            value={watch('profileType')}
            onChange={(v) => setValue('profileType', v, { shouldDirty: true })}
          />
          <OptionGrid
            legend="Experience level"
            options={EXPERIENCE_LEVELS.map((l) => ({ value: l, title: EXPERIENCE_LABELS[l] }))}
            value={watch('experienceLevel')}
            onChange={(v) => setValue('experienceLevel', v, { shouldDirty: true })}
          />
        </>
      );
      break;
    case 3:
      body = (
        <Controller
          control={control}
          name="skills"
          render={({ field }) => (
            <TagInput id="skills" value={field.value ?? []} onChange={field.onChange} suggestions={TECH_SUGGESTIONS} max={30} placeholder="Languages, frameworks, tools…" />
          )}
        />
      );
      break;
    case 4:
      body = (
        <Controller
          control={control}
          name="interests"
          render={({ field }) => (
            <TagInput id="interests" value={field.value ?? []} onChange={field.onChange} suggestions={INTEREST_SUGGESTIONS} max={20} placeholder="What do you like building?" />
          )}
        />
      );
      break;
    case 5:
      body = (
        <div className="grid gap-2">
          {COLLABORATION_OPTIONS.map((o) => (
            <Checkbox key={o.key} label={o.label} {...register(`collaboration.${o.key}` as const)} />
          ))}
        </div>
      );
      break;
    default:
      body = (
        <>
          <div className="rounded-md border border-line bg-canvas p-3 text-sm text-muted">
            GitHub connection (repositories, activity and AI building summaries) arrives in Phase 2. It's not available yet. You can connect it later from settings.
          </div>
          <FormField label="GitHub profile link" htmlFor="github" error={errors.links?.github?.message} hint="Optional. A plain link on your profile, not a verified connection.">
            <Input id="github" type="url" placeholder="https://github.com/username" invalid={!!errors.links?.github} {...register('links.github')} />
          </FormField>
        </>
      );
  }

  return (
    <div className="min-h-dvh px-4 py-8">
      <div className="mx-auto max-w-xl">
        <div className="flex items-center justify-between">
          <Logo />
          <span className="font-mono text-xs text-muted">
            Step {step} of {ONBOARDING_STEPS}
          </span>
        </div>

        <div
          className="mt-6 h-1 overflow-hidden rounded-full bg-elevated"
          role="progressbar"
          aria-valuemin={1}
          aria-valuemax={ONBOARDING_STEPS}
          aria-valuenow={step}
          aria-label="Onboarding progress"
        >
          <div className="h-full bg-primary transition-all duration-300" style={{ width: `${(step / ONBOARDING_STEPS) * 100}%` }} />
        </div>

        <div className="mt-6 rounded-lg border border-line bg-surface p-6">
          <h1 className="text-xl font-semibold tracking-tight">{TITLES[step - 1]}</h1>
          <div className="mt-5 space-y-4">
            {formError && <FormAlert>{formError}</FormAlert>}
            {pickError && <FormAlert>{pickError}</FormAlert>}
            {body}
          </div>
          <div className="mt-6 flex items-center justify-between">
            <Button variant="ghost" disabled={step === 1 || busy} onClick={() => { setPickError(null); setFormError(null); setStep(step - 1); }}>
              Back
            </Button>
            <Button onClick={next} loading={busy}>
              {step === ONBOARDING_STEPS ? 'Finish' : 'Continue'}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}