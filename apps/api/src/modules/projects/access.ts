import type { Action, Role } from '@taskflow/shared';
import { can } from '@taskflow/shared';
import type { Db } from '../../db/client.js';
import { forbidden, notFound } from '../../errors.js';

type Tx = Pick<Db, 'projectMember'>;

export async function roleIn(db: Tx, projectId: string, userId: string): Promise<Role | null> {
  const m = await db.projectMember.findUnique({ where: { projectId_userId: { projectId, userId } } });
  return m?.role ?? null;
}

/** 404 when the caller cannot see the project, 403 when visible but action forbidden. */
export async function authorize(db: Tx, projectId: string, userId: string, action: Action, what = 'Project') {
  const role = await roleIn(db, projectId, userId);
  if (role === null) throw notFound(what);
  if (!can(role, action)) throw forbidden();
  return role;
}

export const isUuid = (s: string) => /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(s);
