import type { ZodType } from 'zod';
import { invalid } from '../errors.js';

export function parse<T>(schema: ZodType<T>, data: unknown, what = 'Invalid input'): T {
  const r = schema.safeParse(data);
  if (r.success) return r.data;
  const fieldErrors: Record<string, string[]> = {};
  for (const issue of r.error.issues) {
    const key = issue.path.join('.') || '_';
    (fieldErrors[key] ??= []).push(issue.message);
  }
  throw invalid(what, fieldErrors);
}
