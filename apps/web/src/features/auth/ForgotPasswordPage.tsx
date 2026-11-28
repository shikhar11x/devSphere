import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation } from '@tanstack/react-query';
import { MailCheck } from 'lucide-react';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link } from 'react-router-dom';
import { forgotPasswordSchema, type ForgotPasswordInput } from '@devsphere/shared';
import { Button } from '@/components/ui/Button';
import { FormField } from '@/components/ui/FormField';
import { Input } from '@/components/ui/Input';
import { AuthLayout, FormAlert } from './AuthLayout';
import { applyServerError } from './formErrors';
import { authApi } from './api';

export default function ForgotPasswordPage() {
  const [sent, setSent] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const forgot = useMutation({ mutationFn: authApi.forgot });
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<ForgotPasswordInput>({ resolver: zodResolver(forgotPasswordSchema) });

  const onSubmit = handleSubmit(async (values) => {
    setFormError(null);
    try {
      await forgot.mutateAsync(values);
      setSent(true);
    } catch (e) {
      setFormError(applyServerError(e, setError));
    }
  });

  const back = (
    <Link to="/login" className="text-primary hover:underline">
      Back to sign in
    </Link>
  );

  if (sent) {
    return (
      <AuthLayout title="Check your email" footer={back}>
        <div className="flex gap-3">
          <MailCheck className="mt-0.5 size-5 shrink-0 text-success" aria-hidden />
          <div className="space-y-2 text-sm text-muted">
            <p>If an account exists for that email, we've sent a link to reset your password. It expires in 30 minutes.</p>
            {import.meta.env.DEV && (
              <p className="rounded-md border border-line bg-canvas p-2 text-xs">
                Dev mode: email sending isn't connected yet, so the reset link is printed in your API terminal.
              </p>
            )}
          </div>
        </div>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout title="Reset your password" subtitle="Enter your email and we'll send you a reset link." footer={back}>
      <form onSubmit={onSubmit} noValidate className="space-y-4">
        {formError && <FormAlert>{formError}</FormAlert>}
        <FormField label="Email" htmlFor="email" error={errors.email?.message}>
          <Input id="email" type="email" autoComplete="email" invalid={!!errors.email} {...register('email')} />
        </FormField>
        <Button type="submit" className="w-full" loading={forgot.isPending}>
          Send reset link
        </Button>
      </form>
    </AuthLayout>
  );
}