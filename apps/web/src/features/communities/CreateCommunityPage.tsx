import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { Link, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { TECH_SUGGESTIONS, createCommunitySchema } from '@devsphere/shared';
import { Button, buttonClass } from '@/components/ui/Button';
import { FormField } from '@/components/ui/FormField';
import { Input } from '@/components/ui/Input';
import { TagInput } from '@/components/ui/TagInput';
import { Textarea } from '@/components/ui/Textarea';
import { FormAlert } from '@/features/auth/AuthLayout';
import { applyServerError } from '@/features/auth/formErrors';
import { useCreateCommunity } from './hooks';

interface Values {
  name: string;
  slug: string;
  description: string;
  rules: string; // one rule per line
  tags: string[];
}

const toSlug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 30);

export default function CreateCommunityPage() {
  const navigate = useNavigate();
  const create = useCreateCommunity();
  const [formError, setFormError] = useState<string | null>(null);
  const [slugTouched, setSlugTouched] = useState(false);
  const {
    register, handleSubmit, control, setValue, setError,
    formState: { errors },
  } = useForm<Values>({ defaultValues: { name: '', slug: '', description: '', rules: '', tags: [] } });

  const onSubmit = handleSubmit(async (values) => {
    setFormError(null);
    const parsed = createCommunitySchema.safeParse({
      name: values.name,
      slug: values.slug,
      description: values.description,
      rules: values.rules.split('\n').map((r) => r.trim()).filter(Boolean),
      tags: values.tags,
    });
    if (!parsed.success) {
      for (const [field, msgs] of Object.entries(parsed.error.flatten().fieldErrors)) {
        if (msgs?.[0]) setError(field as keyof Values, { message: msgs[0] });
      }
      return;
    }
    try {
      const { community } = await create.mutateAsync(parsed.data);
      toast.success('Community created');
      navigate(`/app/communities/${community.slug}`);
    } catch (e) {
      setFormError(applyServerError(e, setError, { SLUG_TAKEN: 'slug' }));
    }
  });

  return (
    <form onSubmit={onSubmit} noValidate className="mx-auto max-w-2xl space-y-4">
      <h1 className="text-xl font-semibold tracking-tight">Create a community</h1>
      {formError && <FormAlert>{formError}</FormAlert>}

      <div className="space-y-4 rounded-lg border border-line bg-surface p-5">
        <FormField label="Name" htmlFor="name" error={errors.name?.message}>
          <Input
            id="name"
            maxLength={50}
            invalid={!!errors.name}
            {...register('name', { onChange: (e) => !slugTouched && setValue('slug', toSlug(e.target.value)) })}
          />
        </FormField>
        <FormField label="Address" htmlFor="slug" error={errors.slug?.message} hint="Appears as c/your-address. Can't be changed later.">
          <Input
            id="slug"
            className="font-mono"
            autoCapitalize="none"
            spellCheck={false}
            invalid={!!errors.slug}
            {...register('slug', { onChange: () => setSlugTouched(true) })}
          />
        </FormField>
        <FormField label="Description" htmlFor="description" error={errors.description?.message}>
          <Textarea id="description" maxLength={500} invalid={!!errors.description} {...register('description')} />
        </FormField>
        <FormField label="Rules" htmlFor="rules" error={errors.rules?.message} hint="Optional. One rule per line, up to 10.">
          <Textarea id="rules" className="min-h-24" {...register('rules')} />
        </FormField>
        <FormField label="Tags" htmlFor="tags" error={errors.tags?.message} hint="Up to 5">
          <Controller
            control={control}
            name="tags"
            render={({ field }) => (
              <TagInput id="tags" value={field.value} onChange={field.onChange} suggestions={TECH_SUGGESTIONS} max={5} placeholder="e.g. flutter" />
            )}
          />
        </FormField>
      </div>

      <div className="flex justify-end gap-2">
        <Link to="/app/communities" className={buttonClass('ghost')}>
          Cancel
        </Link>
        <Button type="submit" loading={create.isPending}>
          Create community
        </Button>
      </div>
    </form>
  );
}