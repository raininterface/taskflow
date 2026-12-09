import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { ChevronDown, MoreHorizontal, Plus, Trash2, UserCog } from 'lucide-react';
import { emailSchema, ROLES } from '@taskflow/shared';
import type { MemberDto, Role } from '@taskflow/shared';
import { ProjectMarker } from '../../components/pixel.tsx';
import { Button, IconButton } from '../../components/ui/button.tsx';
import { TextInput } from '../../components/ui/fields.tsx';
import { NativeSelect } from '../../components/ui/select.tsx';
import { Avatar, EmptyState, ErrorState, Skeleton, useToast } from '../../components/ui/feedback.tsx';
import { ActionMenu, ChoiceMenu, ConfirmDialog, Modal } from '../../components/ui/overlays.tsx';
import { ApiError, errorMessage } from '../../lib/api.ts';
import { useMe, useMemberMutations, useMembers, useProjects } from '../../lib/queries.ts';

const addSchema = z.object({ email: emailSchema, role: z.enum(ROLES) });
type AddValues = z.input<typeof addSchema>;

function AddMemberDialog({ projectId, onClose }: { projectId: string; onClose: () => void }) {
  const { add } = useMemberMutations(projectId);
  const toast = useToast();
  const { register, handleSubmit, setError, formState: { errors } } = useForm<AddValues>({ resolver: zodResolver(addSchema), defaultValues: { email: '', role: 'MEMBER' } });
  const onSubmit = handleSubmit((v) => add.mutate({ email: v.email, role: v.role as Role }, {
    onSuccess: (m) => { toast.success(`${m.name} added`); onClose(); },
    onError: (e) => { if (e instanceof ApiError && e.fieldErrors?.email) setError('email', { message: e.fieldErrors.email[0] }); else toast.error(errorMessage(e)); },
  }));
  return (
    <Modal open onOpenChange={(o) => !o && onClose()} title="Add member" description="Add someone who already has a TaskFlow account.">
      <form onSubmit={onSubmit} noValidate>
        <TextInput label="Email address" type="email" autoFocus error={errors.email?.message} {...register('email')} />
        <NativeSelect label="Role" {...register('role')}><option value="MEMBER">Member</option><option value="ADMIN">Admin</option></NativeSelect>
        <div className="flex justify-end gap-2"><Button onClick={onClose}>Cancel</Button><Button type="submit" variant="primary" loading={add.isPending}>Add member</Button></div>
      </form>
    </Modal>
  );
}

export function TeamPage() {
  const projects = useProjects();
  const me = useMe().data!;
  const [selected, setSelected] = useState<string | undefined>();
  const items = projects.data?.items ?? [];
  useEffect(() => { if (!selected || !items.some((p) => p.id === selected)) setSelected(items[0]?.id); }, [items, selected]);
  const project = items.find((p) => p.id === selected);
  const members = useMembers(selected);
  const mut = useMemberMutations(selected ?? '');
  const toast = useToast();
  const [adding, setAdding] = useState(false);
  const [removing, setRemoving] = useState<MemberDto | null>(null);
  const isAdmin = project?.role === 'ADMIN';
  const fail = (e: unknown) => toast.error(errorMessage(e));

  return (
    <div>
      <div className="mb-6 flex items-center gap-3">
        <div><h1 className="text-2xl font-semibold leading-tight tracking-tight">Team</h1><p className="mt-1 text-[13px] text-fg-2">Who works on each project, and what they can change.</p></div>
        <div className="grow" />
        {isAdmin && <Button variant="primary" onClick={() => setAdding(true)}><Plus size={15} aria-hidden="true" />Add member</Button>}
      </div>
      {projects.isPending ? (
        // Same structure as the loaded page (project picker row, then the members table), so nothing moves when it arrives.
        <div aria-hidden="true">
          <div className="mb-4 flex h-8 items-center gap-2 max-md:h-10"><Skeleton className="size-5" /><Skeleton className="h-full w-40" /></div>
          <Skeleton className="h-40" />
        </div>
      ) : items.length === 0 ? <EmptyState title="No projects yet" description="Create a project first, then add teammates to it by email." />
        : (
          <>
            <div className="mb-4 flex items-center gap-2">
              <ProjectMarker id={selected ?? ''} name={project?.name} size={20} />
              <label className="sr-only" htmlFor="team-project">Project</label>
              <div className="relative">
                <select id="team-project" value={selected} onChange={(e) => setSelected(e.target.value)} className="t-hover h-8 appearance-none rounded-sm border border-line-strong bg-canvas pl-2.5 pr-8 text-[13px] hover:border-white/20 focus-visible:border-fg-3 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-white/[0.07] max-md:h-10">
                  {items.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
                </select>
                <ChevronDown size={14} className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-fg-3" aria-hidden="true" />
              </div>
              {project && <span className="rounded-full border border-line px-2 py-0.5 text-[11px] text-fg-2">Your role: {project.role === 'ADMIN' ? 'Admin' : 'Member'}</span>}
            </div>
            {members.isPending ? <Skeleton className="h-40" /> : members.isError ? <ErrorState message={errorMessage(members.error)} onRetry={() => void members.refetch()} /> : (
              <div className="overflow-hidden rounded-lg border border-line bg-white/[0.015]" role="table" aria-label="Project members">
                <div role="row" className="grid h-10 grid-cols-[1.2fr_1.3fr_.7fr_40px] items-center gap-4 border-b border-line bg-white/[0.025] px-4 text-xs text-fg-2 max-md:grid-cols-[1fr_auto_44px]">
                  <span role="columnheader">Member</span><span role="columnheader" className="max-md:hidden">Email address</span><span role="columnheader">Role</span><span role="columnheader" className="sr-only">Actions</span>
                </div>
                {members.data.items.map((m) => (
                  <div role="row" key={m.userId} data-testid="member-row" className="grid min-h-12 grid-cols-[1.2fr_1.3fr_.7fr_40px] items-center gap-4 border-b border-line px-4 py-1.5 text-[13px] last:border-b-0 max-md:grid-cols-[1fr_auto_44px]">
                    <span role="cell" className="flex min-w-0 items-center gap-2.5"><Avatar name={m.name} size={24} /><span className="truncate">{m.name}</span>{m.userId === me.id && <span className="text-[11px] text-fg-3">(you)</span>}</span>
                    <span role="cell" className="truncate text-xs text-fg-2 max-md:hidden">{m.email}</span>
                    <span role="cell">{isAdmin ? (
                      <ChoiceMenu label={`Role of ${m.name}`} value={m.role} onChange={(role) => mut.setRole.mutate({ userId: m.userId, role }, { onSuccess: () => toast.success('Role updated'), onError: fail })}
                        choices={[{ value: 'ADMIN', text: 'Admin', label: <span>Admin</span> }, { value: 'MEMBER', text: 'Member', label: <span>Member</span> }]}
                        trigger={<button aria-label={`Role of ${m.name}: ${m.role === 'ADMIN' ? 'Admin' : 'Member'}`} className="t-press -ml-2 inline-flex h-8 items-center gap-1 rounded-sm px-2 hover:bg-hover max-md:h-10">{m.role === 'ADMIN' ? 'Admin' : 'Member'}</button>} />
                    ) : (m.role === 'ADMIN' ? 'Admin' : 'Member')}</span>
                    <span role="cell">{(isAdmin || m.userId === me.id) && (
                      <ActionMenu label={`Actions for ${m.name}`} trigger={<IconButton label={`Actions for ${m.name}`}><MoreHorizontal size={16} /></IconButton>}
                        items={[{ label: m.userId === me.id ? 'Leave project' : 'Remove from project', icon: m.userId === me.id ? <UserCog size={14} /> : <Trash2 size={14} />, danger: true, onSelect: () => setRemoving(m) }]} />
                    )}</span>
                  </div>
                ))}
              </div>
            )}
          </>
        )}
      {adding && selected && <AddMemberDialog projectId={selected} onClose={() => setAdding(false)} />}
      <ConfirmDialog
        open={!!removing} onOpenChange={(o) => !o && setRemoving(null)} title={removing?.userId === me.id ? 'Leave this project?' : `Remove ${removing?.name}?`}
        description={<>{removing?.name} will lose access to {project?.name} and be unassigned from their tasks.</>} confirmLabel={removing?.userId === me.id ? 'Leave project' : 'Remove member'} loading={mut.remove.isPending}
        onConfirm={() => removing && mut.remove.mutate(removing.userId, { onSuccess: () => { toast.success('Member removed'); setRemoving(null); }, onError: (e) => { setRemoving(null); fail(e); } })}
      />
    </div>
  );
}
