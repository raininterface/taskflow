import { createContext, useCallback, useContext, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { PRIORITIES, STATUSES, createTaskSchema } from '@taskflow/shared';
import type { Priority, Status } from '@taskflow/shared';
import { Modal } from '../../components/ui/overlays.tsx';
import { Button } from '../../components/ui/button.tsx';
import { TextArea, TextInput } from '../../components/ui/fields.tsx';
import { NativeSelect } from '../../components/ui/select.tsx';
import { useToast } from '../../components/ui/feedback.tsx';
import { PRIORITY_LABEL, STATUS_LABEL } from '../../components/pixel.tsx';
import { ApiError, errorMessage } from '../../lib/api.ts';
import { useCreateTask, useMembers, useProjects } from '../../lib/queries.ts';

interface ComposerDefaults { projectId?: string; status?: Status }
const ComposerContext = createContext<{ open: (d?: ComposerDefaults) => void } | null>(null);
export const useComposer = () => {
  const c = useContext(ComposerContext);
  if (!c) throw new Error('ComposerProvider missing');
  return c;
};

export function ComposerProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<{ open: boolean; defaults: ComposerDefaults; nonce: number }>({ open: false, defaults: {}, nonce: 0 });
  const open = useCallback((defaults: ComposerDefaults = {}) => setState((s) => ({ open: true, defaults, nonce: s.nonce + 1 })), []);
  const api = useMemo(() => ({ open }), [open]);
  return (
    <ComposerContext.Provider value={api}>
      {children}
      <Modal open={state.open} onOpenChange={(o) => setState((s) => ({ ...s, open: o }))} title="New task" width="max-w-lg">
        <ComposerForm key={state.nonce} defaults={state.defaults} onDone={() => setState((s) => ({ ...s, open: false }))} />
      </Modal>
    </ComposerContext.Provider>
  );
}

const formSchema = z.object({
  projectId: z.string().min(1, 'Choose a project'),
  title: createTaskSchema.shape.title,
  description: z.string().max(5000),
  status: z.enum(STATUSES),
  priority: z.enum(PRIORITIES),
  dueDate: z.string().regex(/^(\d{4}-\d{2}-\d{2})?$/, 'Use a valid date'),
  assigneeId: z.string(),
  labels: z.string(),
});
type Values = z.input<typeof formSchema>;

function ComposerForm({ defaults, onDone }: { defaults: ComposerDefaults; onDone: () => void }) {
  const projects = useProjects();
  const create = useCreateTask();
  const toast = useToast();
  const items = projects.data?.items ?? [];
  const { register, handleSubmit, watch, setError, formState: { errors } } = useForm<Values>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      projectId: defaults.projectId ?? '', title: '', description: '', status: defaults.status ?? 'TODO', priority: 'NORMAL', dueDate: '', assigneeId: '', labels: '',
    },
  });
  const projectId = watch('projectId') || (items.length === 1 ? items[0]!.id : '');
  const members = useMembers(projectId || undefined);

  const onSubmit = handleSubmit((v) => {
    const labels = v.labels.split(',').map((s) => s.trim()).filter(Boolean);
    create.mutate(
      {
        projectId: projectId, title: v.title, description: v.description || null, status: v.status as Status, priority: v.priority as Priority,
        dueDate: v.dueDate || null, assigneeId: v.assigneeId || null, labels,
      },
      {
        onSuccess: (t) => { toast.success(`${t.key} created`); onDone(); },
        onError: (e) => {
          if (e instanceof ApiError && e.fieldErrors) {
            for (const [k, m] of Object.entries(e.fieldErrors)) if (k in v) setError(k as keyof Values, { message: m[0] });
          }
          toast.error(errorMessage(e));
        },
      },
    );
  });

  if (!projects.isPending && items.length === 0) {
    return <p className="text-[13px] text-fg-2">Create a project first to add tasks.</p>;
  }
  return (
    <form onSubmit={onSubmit} noValidate>
      <TextInput label="Title" autoFocus maxLength={200} error={errors.title?.message} {...register('title')} />
      <TextArea label="Description" error={errors.description?.message} {...register('description')} />
      <div className="grid grid-cols-2 gap-x-3 max-sm:grid-cols-1">
        <NativeSelect label="Project" error={errors.projectId?.message} {...register('projectId')}>
          <option value="">Select a project</option>
          {items.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
        </NativeSelect>
        <NativeSelect label="Assignee" {...register('assigneeId')} disabled={!projectId}>
          <option value="">Unassigned</option>
          {members.data?.items.map((m) => <option key={m.userId} value={m.userId}>{m.name}</option>)}
        </NativeSelect>
        <NativeSelect label="Status" {...register('status')}>{STATUSES.map((s) => <option key={s} value={s}>{STATUS_LABEL[s]}</option>)}</NativeSelect>
        <NativeSelect label="Priority" {...register('priority')}>{PRIORITIES.map((p) => <option key={p} value={p}>{PRIORITY_LABEL[p]}</option>)}</NativeSelect>
        <TextInput label="Due date" type="date" error={errors.dueDate?.message} {...register('dueDate')} />
        <TextInput label="Labels" placeholder="bug, backend" hint="Comma-separated, up to 5." {...register('labels')} />
      </div>
      <div className="mt-4 flex justify-end gap-2 border-t border-line pt-4">
        <Button onClick={onDone}>Cancel</Button>
        <Button type="submit" variant="primary" loading={create.isPending}>Create task</Button>
      </div>
    </form>
  );
}
