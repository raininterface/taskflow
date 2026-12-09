import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { parse } from 'yaml';

/** Serves docs/openapi.yaml (single source of truth for the API contract). */
const file = fileURLToPath(new URL('../../../../docs/openapi.yaml', import.meta.url));
export const openApiSpec = (() => {
  try { return parse(readFileSync(file, 'utf8')) as Record<string, unknown>; } catch { return { openapi: '3.1.0', info: { title: 'TaskFlow API', version: '1.0.0' }, paths: {} }; }
})();
