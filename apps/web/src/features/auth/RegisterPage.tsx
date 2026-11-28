import { zodResolver } from '@hookform/resolvers/zod';
import { useQuery } from '@tanstack/react-query';
import { useState, type ReactNode } from 'react';
import { useForm } from 'react-hook-form';
import { Link } from 'react-router-dom';
import { registerSchema, type RegisterInput } from '@devsphere/shared';
import { Button } from '@/components/ui/Button';
import { FormField } from '@/components/ui/FormField';
import { Input } from '@/components/ui/Input';
import { useDebounce } from '@/hooks/useDebounce';
import { api } from '@/lib/apiClient';
import { AuthLayout, FormAlert } from './AuthLayout';
import { applyServerError } from './formErrors';
import { useRegister } from './hooks';

export default function RegisterPage() {
  const registerUser = useRegister();
  const [formError, setFormError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    setError,
    watch,
    formState: { errors },
  } = useForm<RegisterInput>({ resolver: zodResolver(registerSchema), mode: 'onTouched' });

  // Live username availability (debounced, one request per pause in typing)
  const typed = (watch('username') ?? '').trim().toLowerCase();
  const debounced = useDebounce(typed, 400);
  const availability = useQuery({
    queryKey: ['username-available', debounced],
    queryFn: () =>
      api.get<{ available: boolean; reason: string | null }>(
        `/profiles/username-available?u=${encodeURIComponent(debounced)}`,
      ),
    enabled: debounced.length >= 3,
    staleTime: 30_000,
  });

  let usernameHint: ReactNode = 'Letters, numbers and underscores. This becomes your public profile address.';
  if (typed.length >= 3) {
    if (typed !== debounced || availability.isFetching) {
      usernameHint = 'Checking…';
    } else if (availability.data) {
      usernameHint = availability.data.available ? (
        <span className="text-success">@{typed} is available</span>
      ) : (
        <span className="text-danger">{availability.data.reason}</span>
      );
    }
  }

  const onSubmit = handleSubmit(async (values) => {
    setFormError(null);
    try {
      await registerUser.mutateAsync(values);
    } catch (e) {
      setFormError(applyServerError(e, setError, { EMAIL_TAKEN: 'email', USERNAME_TAKEN: 'username' }));
    }
  });

  return (
    <AuthLayout
      title="Create your account"
      subtitle="Join the network for developers who build."
      footer={
        <>
          Already have an account?{' '}
          <Link to="/login" className="text-primary hover:underline">
            Sign in
          </Link>
        </>
      }
    >
      <form onSubmit={onSubmit} noValidate className="space-y-4">
        {formError && <FormAlert>{formError}</FormAlert>}
        <FormField label="Name" htmlFor="displayName" error={errors.displayName?.message}>
          <Input id="displayName" autoComplete="name" invalid={!!errors.displayName} {...register('displayName')} />
        </FormField>
        <FormField label="Username" htmlFor="username" error={errors.username?.message} hint={usernameHint}>
          <Input
            id="username"
            autoComplete="username"
            autoCapitalize="none"
            spellCheck={false}
            className="font-mono"
            invalid={!!errors.username}
            {...register('username')}
          />
        </FormField>
        <FormField label="Email" htmlFor="email" error={errors.email?.message}>
          <Input id="email" type="email" autoComplete="email" invalid={!!errors.email} {...register('email')} />
        </FormField>
        <FormField label="Password" htmlFor="password" error={errors.password?.message} hint="At least 10 characters.">
          <Input id="password" type="password" autoComplete="new-password" invalid={!!errors.password} {...register('password')} />
        </FormField>
        <Button type="submit" className="w-full" loading={registerUser.isPending}>
          Create account
        </Button>
      </form>
    </AuthLayout>
  );
}