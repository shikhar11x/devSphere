import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation } from '@tanstack/react-query';
import { useState, type ReactNode } from 'react';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { z } from 'zod';
import { passwordSchema } from '@devsphere/shared';
import { Button } from '@/components/ui/Button';
import { Checkbox } from '@/components/ui/Checkbox';
import { FormField } from '@/components/ui/FormField';
import { Input } from '@/components/ui/Input';
import { FormAlert } from '@/features/auth/AuthLayout';
import { applyServerError } from '@/features/auth/formErrors';
import { useMe } from '@/features/auth/hooks';
import { useMyProfile, useUpdateProfile } from '@/features/profiles/hooks';
import { api } from '@/lib/apiClient';
import { errMsg } from '@/lib/utils';

const schema = z
  .object({
    currentPassword: z.string().min(1, 'Enter your current password'),
    newPassword: passwordSchema,
    confirm: z.string(),
  })
  .refine((v) => v.newPassword === v.confirm, { path: ['confirm'], message: 'Passwords do not match' });
type Values = z.infer<typeof schema>;

function Section({ title, description, children }: { title: string; description?: string; children: ReactNode }) {
  return (
    <section className="rounded-lg border border-line bg-surface p-5">
      <h2 className="text-sm font-semibold">{title}</h2>
      {description && <p className="mt-0.5 text-xs text-muted">{description}</p>}
      <div className="mt-4 space-y-4">{children}</div>
    </section>
  );
}

function PasswordForm() {
  const [formError, setFormError] = useState<string | null>(null);
  const change = useMutation({
    mutationFn: (v: Values) =>
      api.post<{ message: string }>('/auth/change-password', { currentPassword: v.currentPassword, newPassword: v.newPassword }),
  });
  const {
    register, handleSubmit, reset, setError,
    formState: { errors },
  } = useForm<Values>({ resolver: zodResolver(schema) });

  const onSubmit = handleSubmit(async (v) => {
    setFormError(null);
    try {
      await change.mutateAsync(v);
      toast.success('Password changed. Your other devices were signed out.');
      reset();
    } catch (e) {
      setFormError(applyServerError(e, setError, { WRONG_PASSWORD: 'currentPassword' }));
    }
  });

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-4">
      {formError && <FormAlert>{formError}</FormAlert>}
      <FormField label="Current password" htmlFor="currentPassword" error={errors.currentPassword?.message}>
        <Input id="currentPassword" type="password" autoComplete="current-password" invalid={!!errors.currentPassword} {...register('currentPassword')} />
      </FormField>
      <FormField label="New password" htmlFor="newPassword" error={errors.newPassword?.message} hint="At least 10 characters.">
        <Input id="newPassword" type="password" autoComplete="new-password" invalid={!!errors.newPassword} {...register('newPassword')} />
      </FormField>
      <FormField label="Confirm new password" htmlFor="confirm" error={errors.confirm?.message}>
        <Input id="confirm" type="password" autoComplete="new-password" invalid={!!errors.confirm} {...register('confirm')} />
      </FormField>
      <Button type="submit" loading={change.isPending}>
        Change password
      </Button>
    </form>
  );
}

const PRIVACY = [
  { key: 'showLocation', label: 'Show my location on my profile' },
  { key: 'showActivity', label: 'Show my posts on my public profile' },
  { key: 'searchable', label: 'Appear in developer discovery', description: 'Developer discovery arrives in Phase 3. This choice is saved for then.' },
] as const;

export default function SettingsPage() {
  const { data: user } = useMe();
  const profile = useMyProfile();
  const update = useUpdateProfile();

  const toggle = (key: (typeof PRIVACY)[number]['key'], value: boolean) =>
    update.mutate({ privacy: { [key]: value } }, { onSuccess: () => toast.success('Saved'), onError: (e) => toast.error(errMsg(e)) });

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <h1 className="text-xl font-semibold tracking-tight">Settings</h1>

      <Section title="Account">
        <div>
          <p className="text-[13px] font-medium">Email</p>
          <p className="mt-1 text-sm text-muted">{user?.email}</p>
          <p className="mt-1 text-xs text-muted">Email verification and changing your email aren't built yet.</p>
        </div>
      </Section>

      <Section title="Password">
        <PasswordForm />
      </Section>

      <Section title="Privacy" description="Changes apply immediately.">
        {profile.isLoading ? (
          <div className="h-24 animate-pulse rounded-md bg-elevated" role="status" aria-label="Loading" />
        ) : profile.isError || !profile.data ? (
          <p className="text-sm text-muted">
            Couldn't load your settings.{' '}
            <button type="button" onClick={() => profile.refetch()} className="text-primary hover:underline">
              Try again
            </button>
          </p>
        ) : (
          <div className="space-y-2">
            {PRIVACY.map((p) => (
              <Checkbox
                key={p.key}
                label={p.label}
                description={'description' in p ? p.description : undefined}
                checked={profile.data!.privacy?.[p.key] ?? true}
                disabled={update.isPending}
                onChange={(e) => toggle(p.key, e.target.checked)}
              />
            ))}
          </div>
        )}
      </Section>

      <Section title="Delete account">
        <p className="text-sm text-muted">Account deletion isn't built yet.</p>
      </Section>
    </div>
  );
}