import { z } from 'zod';

export const STATUSES = ['BACKLOG', 'TODO', 'IN_PROGRESS', 'IN_REVIEW', 'DONE'] as const;
export const PRIORITIES = ['LOW', 'NORMAL', 'HIGH'] as const;
export const ROLES = ['ADMIN', 'MEMBER'] as const;

export const statusSchema = z.enum(STATUSES);
export const prioritySchema = z.enum(PRIORITIES);
export const roleSchema = z.enum(ROLES);

export type Status = z.infer<typeof statusSchema>;
export type Priority = z.infer<typeof prioritySchema>;
export type Role = z.infer<typeof roleSchema>;

export const PASSWORD_MIN = 12;
export const PASSWORD_MAX = 128;

/** Email: trimmed, lower-cased, then validated. */
export const emailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .pipe(z.string().max(254).email('Enter a valid email address'));

export const passwordSchema = z
  .string()
  .min(PASSWORD_MIN, `Password must be at least ${PASSWORD_MIN} characters`)
  .max(PASSWORD_MAX, `Password must be at most ${PASSWORD_MAX} characters`);

export const nameSchema = z.string().trim().min(1, 'Name is required').max(80);

export const registerSchema = z.object({
  name: nameSchema,
  email: emailSchema,
  password: passwordSchema,
});
export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, 'Password is required').max(PASSWORD_MAX),
});
export const updateProfileSchema = z
  .object({ name: nameSchema, email: emailSchema })
  .partial()
  .refine((v) => Object.keys(v).length > 0, 'Nothing to update');

const isoDate = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'Use YYYY-MM-DD')
  .refine((s) => {
    const d = new Date(`${s}T00:00:00Z`);
    return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === s;
  }, 'Invalid date');
export const dateOnlySchema = isoDate;

export const LABEL_MAX_COUNT = 5;
export const LABEL_MAX_LEN = 24;

/** Normalizes labels: trim, lower-case, drop empties, dedupe. Validates limits. */
export const labelsSchema = z
  .array(z.string())
  .transform((arr) => {
    const seen = new Set<string>();
    const out: string[] = [];
    for (const raw of arr) {
      const l = raw.trim().toLowerCase();
      if (l && !seen.has(l)) {
        seen.add(l);
        out.push(l);
      }
    }
    return out;
  })
  .pipe(
    z
      .array(z.string().min(1).max(LABEL_MAX_LEN, `Labels are at most ${LABEL_MAX_LEN} characters`))
      .max(LABEL_MAX_COUNT, `At most ${LABEL_MAX_COUNT} labels`),
  );

export const TITLE_MAX = 120;
export const DESCRIPTION_MAX = 5000;
export const titleSchema = z
  .string()
  .trim()
  .min(1, 'Title is required')
  .max(TITLE_MAX, `Title must be at most ${TITLE_MAX} characters`);
export const descriptionSchema = z.string().max(DESCRIPTION_MAX);

export const createTaskSchema = z.object({
  projectId: z.string().uuid(),
  title: titleSchema,
  description: descriptionSchema.nullish(),
  status: statusSchema.default('TODO'),
  priority: prioritySchema.default('NORMAL'),
  dueDate: dateOnlySchema.nullish(),
  labels: labelsSchema.default([]),
  assigneeId: z.string().uuid().nullish(),
});
export type CreateTaskInput = z.infer<typeof createTaskSchema>;

export const updateTaskSchema = z
  .object({
    title: titleSchema,
    description: descriptionSchema.nullable(),
    status: statusSchema,
    priority: prioritySchema,
    dueDate: dateOnlySchema.nullable(),
    labels: labelsSchema,
    assigneeId: z.string().uuid().nullable(),
  })
  .partial()
  .refine((v) => Object.keys(v).length > 0, 'Nothing to update');
export type UpdateTaskInput = z.infer<typeof updateTaskSchema>;

export const createProjectSchema = z.object({
  name: z.string().trim().min(1, 'Name is required').max(80),
  description: z.string().max(1000).nullish(),
  dueDate: dateOnlySchema.nullish(),
});
export const updateProjectSchema = z
  .object({
    name: z.string().trim().min(1).max(80),
    description: z.string().max(1000).nullable(),
    dueDate: dateOnlySchema.nullable(),
  })
  .partial()
  .refine((v) => Object.keys(v).length > 0, 'Nothing to update');

export const addMemberSchema = z.object({ email: emailSchema, role: roleSchema.default('MEMBER') });
export const updateMemberSchema = z.object({ role: roleSchema });

const csv = <T extends z.ZodType<unknown, string>>(item: T) =>
  z
    .union([z.string(), z.array(z.string())])
    .transform((v) => (Array.isArray(v) ? v : v.split(',')).map((s) => s.trim()).filter(Boolean))
    .pipe(z.array(item) as unknown as z.ZodType<z.output<T>[], string[]>);

export const DUE_FILTERS = ['overdue', 'today', 'week', 'none'] as const;

/** Query params of GET /tasks. Families are ANDed; values inside a family are ORed. */
export const taskQuerySchema = z.object({
  search: z.string().optional(),
  status: csv(statusSchema).optional(),
  priority: csv(prioritySchema).optional(),
  projectId: csv(z.string().uuid()).optional(),
  assignee: csv(z.union([z.string().uuid(), z.literal('me'), z.literal('none')])).optional(),
  due: csv(z.enum(DUE_FILTERS)).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(50),
});
export type TaskQuery = z.infer<typeof taskQuerySchema>;

export const paginationSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(50),
});

// ---- DTOs ----
export interface UserDto { id: string; name: string; email: string }
export interface MemberDto { userId: string; name: string; email: string; role: Role; createdAt: string }
export interface ProjectDto {
  id: string; name: string; description: string | null; dueDate: string | null;
  createdAt: string; updatedAt: string;
  role: Role; memberCount: number; taskCount: number; doneCount: number;
}
export interface TaskDto {
  id: string; key: string; projectId: string; projectName: string;
  assigneeId: string | null; assignee: { id: string; name: string } | null;
  title: string; description: string | null; status: Status; priority: Priority;
  dueDate: string | null; labels: string[]; overdue: boolean;
  createdById: string; createdAt: string; updatedAt: string;
}
export interface ActivityDto {
  id: string; taskId: string; actor: { id: string; name: string };
  type: 'CREATED' | 'STATUS_CHANGED' | 'PRIORITY_CHANGED' | 'ASSIGNEE_CHANGED';
  metadata: Record<string, unknown>; createdAt: string;
}
export interface Paginated<T> { items: T[]; page: number; limit: number; total: number }
export interface DashboardDto {
  counts: Record<Status, number>; total: number; overdueCount: number; dueSoonCount: number;
  overdue: TaskDto[]; dueSoon: TaskDto[]; today: string;
}
export interface ApiErrorBody { error: { code: string; message: string; fieldErrors?: Record<string, string[]> } }
