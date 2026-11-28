import { zodResolver } from '@hookform/resolvers/zod';
import { useState, type ReactNode } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { Link, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import {
  COLLABORATION_OPTIONS, EXPERIENCE_LEVELS, INTEREST_SUGGESTIONS, PROFILE_TYPES, TECH_SUGGESTIONS,
  updateProfileSchema, type ProfileView, type UpdateProfileInput,
} from '@devsphere/shared';
import { Button, buttonClass } from '@/components/ui/Button';
import { Checkbox } from '@/components/ui/Checkbox';
import { FormField } from '@/components/ui/FormField';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { TagInput } from '@/components/ui/TagInput';
import { Textarea } from '@/components/ui/Textarea';
import { FormAlert } from '@/features/auth/AuthLayout';
import { applyServerError } from '@/features/auth/formErrors';
import { Button as Btn } from '@/components/ui/Button';
import { useMyProfile, useUpdateProfile } from './hooks';
import { EXPERIENCE_LABELS, PROFILE_TYPE_LABELS } from './labels';

function Section({ title, description, children }: { title: string; description?: string; children: ReactNode }) {
  return (
    <section className="rounded-lg border border-line bg-surface p-5">
      <h2 className="text-sm font-semibold">{title}</h2>
      {description && <p className="mt-0.5 text-xs text-muted">{description}</p>}
      <div className="mt-4 space-y-4">{children}</div>
    </section>
  );
}

export default function EditProfilePage() {
  const q = useMyProfile();

  if (q.isLoading) return <div className="h-96 animate-pulse rounded-lg bg-surface" role="status" aria-label="Loading" />;
  if (q.isError || !q.data) {
    return (
      <div className="rounded-lg border border-line bg-surface p-10 text-center">
        <p className="text-sm text-muted">Couldn't load your profile.</p>
        <Btn variant="secondary" className="mt-4" onClick={() => q.refetch()}>
          Try again
        </Btn>
      </div>
    );
  }
  return <EditForm profile={q.data} />;
}

function EditForm({ profile }: { profile: ProfileView }) {
  const update = useUpdateProfile();
  const navigate = useNavigate();
  const [formError, setFormError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    control,
    setError,
    formState: { errors },
  } = useForm<UpdateProfileInput>({
    resolver: zodResolver(updateProfileSchema),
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
      links: {
        github: profile.links.github ?? '',
        website: profile.links.website ?? '',
        linkedin: profile.links.linkedin ?? '',
        twitter: profile.links.twitter ?? '',
      },
    },
  });

  const onSubmit = handleSubmit(async (values) => {
    setFormError(null);
    try {
      await update.mutateAsync(values);
      toast.success('Profile saved');
      navigate(`/@${profile.username}`);
    } catch (e) {
      setFormError(applyServerError(e, setError));
    }
  });

  const selectValue = { setValueAs: (v: string) => v || undefined };

  return (
    <form onSubmit={onSubmit} noValidate className="mx-auto max-w-2xl space-y-4">
      <div>
        <h1 className="text-xl font-semibold tracking-tight">Edit profile</h1>
        <p className="mt-0.5 font-mono text-xs text-muted">@{profile.username} · username can't be changed</p>
      </div>

      {formError && <FormAlert>{formError}</FormAlert>}

      <Section title="Basics">
        <FormField label="Name" htmlFor="displayName" error={errors.displayName?.message}>
          <Input id="displayName" invalid={!!errors.displayName} {...register('displayName')} />
        </FormField>
        <FormField label="Headline" htmlFor="headline" error={errors.headline?.message} hint="One line, e.g. “Flutter developer building a finance app”">
          <Input id="headline" maxLength={120} invalid={!!errors.headline} {...register('headline')} />
        </FormField>
        <FormField label="Bio" htmlFor="bio" error={errors.bio?.message}>
          <Textarea id="bio" maxLength={500} invalid={!!errors.bio} {...register('bio')} />
        </FormField>
        <FormField label="Location" htmlFor="location" error={errors.location?.message} hint="Optional">
          <Input id="location" invalid={!!errors.location} {...register('location')} />
        </FormField>
      </Section>

      <Section title="Role">
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField label="I am a" htmlFor="profileType" error={errors.profileType?.message}>
            <Select id="profileType" {...register('profileType', selectValue)}>
              <option value="">Select…</option>
              {PROFILE_TYPES.map((t) => (
                <option key={t} value={t}>
                  {PROFILE_TYPE_LABELS[t]}
                </option>
              ))}
            </Select>
          </FormField>
          <FormField label="Experience" htmlFor="experienceLevel" error={errors.experienceLevel?.message}>
            <Select id="experienceLevel" {...register('experienceLevel', selectValue)}>
              <option value="">Select…</option>
              {EXPERIENCE_LEVELS.map((l) => (
                <option key={l} value={l}>
                  {EXPERIENCE_LABELS[l]}
                </option>
              ))}
            </Select>
          </FormField>
        </div>
      </Section>

      <Section title="Skills" description="Self-declared. Verified skills come later and are shown separately.">
        <Controller
          control={control}
          name="skills"
          render={({ field }) => (
            <TagInput
              id="skills"
              value={field.value ?? []}
              onChange={field.onChange}
              suggestions={TECH_SUGGESTIONS}
              max={30}
              placeholder="Add a skill…"
            />
          )}
        />
      </Section>

      <Section title="Interests">
        <Controller
          control={control}
          name="interests"
          render={({ field }) => (
            <TagInput
              id="interests"
              value={field.value ?? []}
              onChange={field.onChange}
              suggestions={INTEREST_SUGGESTIONS}
              max={20}
              placeholder="Add an interest…"
            />
          )}
        />
      </Section>

      <Section title="Collaboration" description="Shown on your profile so others know how to work with you.">
        <div className="grid gap-2 sm:grid-cols-2">
          {COLLABORATION_OPTIONS.map((o) => (
            <Checkbox key={o.key} label={o.label} {...register(`collaboration.${o.key}` as const)} />
          ))}
        </div>
      </Section>

      <Section title="Links" description="Only http(s) links are accepted.">
        {(['github', 'website', 'linkedin', 'twitter'] as const).map((k) => (
          <FormField
            key={k}
            label={{ github: 'GitHub', website: 'Website', linkedin: 'LinkedIn', twitter: 'X / Twitter' }[k]}
            htmlFor={`link-${k}`}
            error={errors.links?.[k]?.message}
          >
            <Input id={`link-${k}`} type="url" placeholder="https://" invalid={!!errors.links?.[k]} {...register(`links.${k}` as const)} />
          </FormField>
        ))}
      </Section>

      <div className="flex justify-end gap-2 pb-4">
        <Link to={`/@${profile.username}`} className={buttonClass('ghost')}>
          Cancel
        </Link>
        <Button type="submit" loading={update.isPending}>
          Save changes
        </Button>
      </div>
    </form>
  );
}