import type { FieldValues, Path, UseFormSetError } from 'react-hook-form';
import { ApiError } from '@/lib/apiClient';

/**
 * Maps an API error onto form fields where possible.
 * Returns a form-level message when it can't be attached to a field, or null if fully handled.
 */
export function applyServerError<T extends FieldValues>(
  err: unknown,
  setError: UseFormSetError<T>,
  fieldByCode: Record<string, Path<T>> = {},
): string | null {
  if (!(err instanceof ApiError)) return 'Something went wrong. Please try again.';

  const mapped = fieldByCode[err.code];
  if (mapped) {
    setError(mapped, { message: err.message });
    return null;
  }

  if (err.code === 'VALIDATION_ERROR' && err.details && typeof err.details === 'object') {
    let handled = false;
    for (const [field, msgs] of Object.entries(err.details as Record<string, string[]>)) {
      if (msgs?.[0]) {
        setError(field as Path<T>, { message: msgs[0] });
        handled = true;
      }
    }
    if (handled) return null;
  }
  return err.message;
}