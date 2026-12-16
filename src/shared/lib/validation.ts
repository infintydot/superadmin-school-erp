import type { FieldValues, Path, UseFormSetError } from 'react-hook-form';
import { ApiError } from '@/api/errors';

/**
 * Maps normalized backend validation errors directly onto React Hook Form fields
 * and returns a clean banner message for non-field / general errors.
 */
export function applyApiErrorsToForm<T extends FieldValues>(
  error: unknown,
  setError: UseFormSetError<T>,
  validFields?: ReadonlySet<string>,
): string {
  if (error instanceof ApiError) {
    let mappedAny = false;
    for (const [field, msg] of Object.entries(error.fieldErrors)) {
      if (!validFields || validFields.has(field)) {
        setError(field as Path<T>, { type: 'server', message: msg });
        mappedAny = true;
      }
    }
    if (mappedAny && error.code === 'VALIDATION_ERROR') {
      return 'Please fix the highlighted fields below.';
    }
    return error.message;
  }
  return 'Something went wrong while processing your request. Please try again.';
}
