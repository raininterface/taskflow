import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { ChevronRight, MoreHorizontal, Pencil, Plus, Trash2 } from 'lucide-react';
import { createProjectSchema } from '@taskflow/shared';
import type { ProjectDto } from '@taskflow/shared';
import { ProjectMarker } from '../../components/pixel.tsx';
import { Button, IconButton } from '../../components/ui/button.tsx';
import { TextArea, TextInput } from '../../components/ui/fields.tsx';
import { EmptyState, ErrorState, Skeleton, useToast } from '../../components/ui/feedback.tsx';
import { ActionMenu, ConfirmDialog, Modal } from '../../components/ui/overlays.tsx';
import { ApiError, errorMessage } from '../../lib/api.ts';
import { useDeleteProject, useProject, useProjects, useSaveProject } from '../../lib/queries.ts';
import { TaskWorkspace } from '../tasks/TaskWorkspace.tsx';

const formSchema = z.object({ name: createProjectSchema.shape.name, description: z.string().max(1000), dueDate: z.string().regex(/^(\d{4}-\d{2}-\d{2})?$/, 'Use a valid date') });
type Values = z.input<typeof formSchema>;

export function ProjectDialog({ open, onOpenChange, project }: { open: boolean; onOpenChange: (o: boolean) => void; project?: ProjectDto }) {
  const save = useSaveProject();
  const toast = useToast();
  const nav = useNavigate();
  const { register, handleSubmit, setError, formState: { errors } } = useForm<Values>({
    resolver: zodResolver(formSchema),
    defaultValues: { name: project?.name ?? '', description: project?.description ?? '', dueDate: project?.dueDate ?? '' },
  });
  const onSubmit = handleSubmit((v) => {
    save.mutate({ id: project?.id, name: v.name, description: v.description || null, dueDate: v.dueDate || null }, {
      onSuccess: (p) => { toast.success(project ? 'Project updated' : `Project “${p.name}” created`); onOpenChange(false); if (!project) nav(`/projects/${p.id}`); },
      onError: (e) => {
        if (e instanceof ApiError && e.fieldErrors) for (const [k, m] of Object.entries(e.fieldErrors)) if (k in v) setError(k as keyof Values, { message: m[0] });
        toast.error(errorMessage(e));
      },
    });
  });
  return (
    <Modal open={open} onOpenChange={onOpenChange} title={project ? 'Edit project' : 'New project'}>
      <form onSubmit={onSubmit} noValidate>
        <TextInput label="Name" autoFocus error={errors.name?.message} {...register('name')} />
        <TextArea label="Description" error={errors.description?.message} {...register('description')} />
        <TextInput label="Due date (optional)" type="date" error={errors.dueDate?.message} {...register('dueDate')} />
        <div className="flex justify-end gap-2">
          <Button onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button type="submit" variant="primary" loading={save.isPending}>{project ? 'Save changes' : 'Create project'}</Button>
        </div>
      </form>
    </Modal>
  );
}

function ProgressBar({ done, total }: { done: number; total: number }) {
  const pct = total ? Math.round((done / total) * 100) : 0;
  return <div role="progressbar" aria-label="Project progress" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} className="h-1 overflow-hidden rounded-full bg-white/[0.06]"><span className="block h-full rounded-full bg-st-done" style={{ width: `${pct}%` }} /></div>;
}

export function ProjectsPage() {
  const projects = useProjects();
  const [creating, setCreating] = useState(false);
  const items = projects.data?.items ?? [];
  return (
    <div>
      <div className="mb-6 flex items-center gap-3">
        <div><h1 className="text-2xl font-semibold leading-tight tracking-tight">Projects</h1><p className="mt-1 text-[13px] text-fg-2">Each project is a shared board with its own members. {projects.data ? `${items.length} project${items.length === 1 ? '' : 's'}.` : ''}</p></div>
        <div className="grow" />
        <Button variant="primary" onClick={() => setCreating(true)}><Plus size={15} aria-hidden="true" />New project</Button>
      </div>
      {projects.isPending ? <div className="grid grid-cols-3 gap-3 max-[1100px]:grid-cols-2 max-md:grid-cols-1">{[0, 1, 2].map((i) => <Skeleton key={i} className="h-[196px] rounded-md" />)}</div>
        : projects.isError ? <ErrorState message={errorMessage(projects.error)} onRetry={() => void projects.refetch()} />
        : items.length === 0 ? <EmptyState title="No projects yet" description="A project is a shared board: add tasks, invite teammates, assign work and set due dates." action={<Button variant="primary" onClick={() => setCreating(true)}><Plus size={15} aria-hidden="true" />Create a project</Button>} />
        : (
          <ul className="grid grid-cols-3 gap-3 max-[1100px]:grid-cols-2 max-md:grid-cols-1">
            {items.map((p) => (
              <li key={p.id} className="t-hover relative flex flex-col rounded-md border border-line bg-white/[0.015] p-5 hover:border-line-strong hover:bg-white/[0.03]" data-testid="project-card">
                <div className="flex items-center gap-3">
                  <ProjectMarker id={p.id} name={p.name} size={28} />
                  <h2 className="min-w-0 flex-1 truncate text-[15px] font-medium"><Link to={`/projects/${p.id}`} className="rounded-xs after:absolute after:inset-0 after:rounded-md after:content-['']">{p.name}</Link></h2>
                  <ChevronRight size={16} className="text-fg-3" aria-hidden="true" />
                </div>
                <p className="mb-5 mt-3 line-clamp-2 min-h-10 text-[13px] text-fg-2">{p.description || 'No description.'}</p>
                <div className="mb-2.5 flex items-center justify-between text-xs text-fg-2"><span>{p.memberCount} member{p.memberCount === 1 ? '' : 's'}</span><span className="tnum">{p.taskCount - p.doneCount} open · {p.doneCount} / {p.taskCount} done</span></div>
                <ProgressBar done={p.doneCount} total={p.taskCount} />
              </li>
            ))}
          </ul>
        )}
      {creating && <ProjectDialog open onOpenChange={setCreating} />}
    </div>
  );
}

export function ProjectPage() {
  const { projectId } = useParams();
  const project = useProject(projectId);
  const [editing, setEditing] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const del = useDeleteProject();
  const nav = useNavigate();
  const toast = useToast();
  if (project.isPending) return <div aria-hidden="true"><div className="mb-5 flex items-center gap-3"><Skeleton className="size-8" /><Skeleton className="h-7 w-48" /></div><Skeleton className="mb-4 h-8 w-full max-w-xl" /><Skeleton className="h-64 rounded-md" /></div>;
  if (project.isError) return <ErrorState message={errorMessage(project.error)} onRetry={() => void project.refetch()} />;
  const p = project.data;
  const isAdmin = p.role === 'ADMIN';
  return (
    <div className="h-full">
      <TaskWorkspace
        projectId={p.id}
        header={
          <div className="flex items-center gap-3">
            <ProjectMarker id={p.id} name={p.name} size={32} />
            <div className="min-w-0">
              <h1 className="truncate text-2xl font-semibold leading-tight tracking-tight">{p.name}</h1>
              <p className="mt-0.5 truncate text-[13px] text-fg-2">{p.taskCount} task{p.taskCount === 1 ? '' : 's'} · {p.memberCount} member{p.memberCount === 1 ? '' : 's'}{p.description ? ` · ${p.description}` : ''}</p>
            </div>
          </div>
        }
        toolbarExtra={isAdmin && (
          <ActionMenu label="Project actions" trigger={<IconButton label="Project actions"><MoreHorizontal size={17} /></IconButton>}
            items={[{ label: 'Edit project', icon: <Pencil size={14} />, onSelect: () => setEditing(true) }, { label: 'Delete project', icon: <Trash2 size={14} />, danger: true, onSelect: () => setDeleting(true) }]} />
        )}
      />
      {editing && <ProjectDialog open onOpenChange={setEditing} project={p} />}
      <ConfirmDialog
        open={deleting} onOpenChange={setDeleting} title={`Delete “${p.name}”?`} confirmLabel="Delete project" loading={del.isPending}
        description={<>This permanently deletes the project, its {p.taskCount} task{p.taskCount === 1 ? '' : 's'}, memberships and activity. This cannot be undone.</>}
        onConfirm={() => del.mutate(p.id, { onSuccess: () => { toast.success(`Project “${p.name}” deleted`); nav('/projects', { replace: true }); }, onError: (e) => { setDeleting(false); toast.error(errorMessage(e)); } })}
      />
    </div>
  );
}
