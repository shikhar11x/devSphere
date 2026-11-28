import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { Link, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { POST_TYPES, TECH_SUGGESTIONS, createPostSchema, type PostType } from '@devsphere/shared';
import { Button, buttonClass } from '@/components/ui/Button';
import { FormField } from '@/components/ui/FormField';
import { Input } from '@/components/ui/Input';
import { TagInput } from '@/components/ui/TagInput';
import { Textarea } from '@/components/ui/Textarea';
import { FormAlert } from '@/features/auth/AuthLayout';
import { applyServerError } from '@/features/auth/formErrors';
import { cn } from '@/lib/utils';
import { useCreatePost } from './hooks';
import { POST_TYPE_HINTS, POST_TYPE_LABELS } from './labels';

interface Values {
  type: PostType;
  title: string;
  body: string;
  tags: string[];
  repoUrl: string;
}

export default function ComposePage() {
  const navigate = useNavigate();
  const create = useCreatePost();
  const [formError, setFormError] = useState<string | null>(null);
  const {
    register, handleSubmit, control, watch, setValue, setError,
    formState: { errors },
  } = useForm<Values>({ defaultValues: { type: 'discussion', title: '', body: '', tags: [], repoUrl: '' } });
  const type = watch('type');

  const onSubmit = handleSubmit(async (values) => {
    setFormError(null);
    // Same schema the server uses (from the shared package)
    const parsed = createPostSchema.safeParse({ ...values, repoUrl: values.repoUrl.trim() || undefined });
    if (!parsed.success) {
      for (const [field, msgs] of Object.entries(parsed.error.flatten().fieldErrors)) {
        if (msgs?.[0]) setError(field as keyof Values, { message: msgs[0] });
      }
      return;
    }
    try {
      const { post } = await create.mutateAsync(parsed.data);
      toast.success('Post published');
      navigate(`/app/post/${post.id}`);
    } catch (e) {
      setFormError(applyServerError(e, setError));
    }
  });

  return (
    <form onSubmit={onSubmit} noValidate className="mx-auto max-w-2xl space-y-4">
      <h1 className="text-xl font-semibold tracking-tight">Create a post</h1>
      {formError && <FormAlert>{formError}</FormAlert>}

      <fieldset className="rounded-lg border border-line bg-surface p-5">
        <legend className="px-1 text-sm font-semibold">Type</legend>
        <div className="mt-1 grid gap-2 sm:grid-cols-2">
          {POST_TYPES.map((t) => (
            <button
              key={t}
              type="button"
              aria-pressed={type === t}
              onClick={() => setValue('type', t)}
              className={cn(
                'rounded-md border p-3 text-left transition-colors',
                type === t ? 'border-primary bg-primary/10' : 'border-line bg-canvas hover:border-muted/40',
              )}
            >
              <span className="block text-sm font-medium">{POST_TYPE_LABELS[t]}</span>
              <span className="block text-xs text-muted">{POST_TYPE_HINTS[t]}</span>
            </button>
          ))}
        </div>
      </fieldset>

      <div className="space-y-4 rounded-lg border border-line bg-surface p-5">
        <FormField label="Title" htmlFor="title" error={errors.title?.message}>
          <Input id="title" maxLength={150} invalid={!!errors.title} {...register('title')} />
        </FormField>
        <FormField label="Details" htmlFor="body" error={errors.body?.message} hint="Plain text. Line breaks are kept.">
          <Textarea id="body" maxLength={10000} className="min-h-40" invalid={!!errors.body} {...register('body')} />
        </FormField>
        <FormField label="Tags" htmlFor="tags" error={errors.tags?.message} hint="Up to 5. They help the right people find your post.">
          <Controller
            control={control}
            name="tags"
            render={({ field }) => (
              <TagInput id="tags" value={field.value} onChange={field.onChange} suggestions={TECH_SUGGESTIONS} max={5} placeholder="e.g. react, flutter" />
            )}
          />
        </FormField>
        <FormField label="Repository link" htmlFor="repoUrl" error={errors.repoUrl?.message} hint="Optional">
          <Input id="repoUrl" type="url" placeholder="https://github.com/you/project" invalid={!!errors.repoUrl} {...register('repoUrl')} />
        </FormField>
      </div>

      <div className="flex justify-end gap-2">
        <Link to="/app" className={buttonClass('ghost')}>
          Cancel
        </Link>
        <Button type="submit" loading={create.isPending}>
          Publish
        </Button>
      </div>
    </form>
  );
}