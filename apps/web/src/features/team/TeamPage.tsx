import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { MoreHorizontal, Plus, Trash2, UserCog } from 'lucide-react';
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
      <div className="mb-5 flex items-center gap-3">
        <div><h1 className="text-2xl font-semibold leading-tight tracking-tight">Team</h1><p className="text-xs text-fg-2">{project ? `Manage members and access for ${project.name}` : 'Members and access'}</p></div>
        <div className="grow" />
        {isAdmin && <Button variant="primary" onClick={() => setAdding(true)}><Plus size={15} aria-hidden="true" />Add member</Button>}
      </div>
      {projects.isPending ? <Skeleton className="h-40" /> : items.length === 0 ? <EmptyState title="No projects yet" description="Create a project to manage its team." />
        : (
          <>
            <div className="mb-4 flex items-center gap-2">
              <ProjectMarker id={selected ?? ''} size={17} />
              <label className="sr-only" htmlFor="team-project">Project</label>
              <select id="team-project" value={selected} onChange={(e) => setSelected(e.target.value)} className="h-8 rounded-sm border border-line-strong bg-raised px-2 text-[13px]">
                {items.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
              </select>
              {project && <span className="text-xs text-fg-2">Your role: {project.role === 'ADMIN' ? 'Admin' : 'Member'}</span>}
            </div>
            {members.isPending ? <Skeleton className="h-40" /> : members.isError ? <ErrorState message={errorMessage(members.error)} onRetry={() => void members.refetch()} /> : (
              <div className="overflow-hidden rounded-md border border-line" role="table" aria-label="Project members">
                <div role="row" className="grid grid-cols-[1.2fr_1.3fr_.7fr_40px] items-center gap-3.5 border-b border-line bg-raised px-4 py-3 text-xs text-fg-2 max-md:grid-cols-[1fr_auto_40px]">
                  <span role="columnheader">Member</span><span role="columnheader" className="max-md:hidden">Email address</span><span role="columnheader">Role</span><span role="columnheader" className="sr-only">Actions</span>
                </div>
                {members.data.items.map((m) => (
                  <div role="row" key={m.userId} data-testid="member-row" className="grid grid-cols-[1.2fr_1.3fr_.7fr_40px] items-center gap-3.5 border-b border-line px-4 py-3 text-[13px] last:border-b-0 max-md:grid-cols-[1fr_auto_40px]">
                    <span role="cell" className="flex items-center gap-2.5"><Avatar name={m.name} />{m.name}{m.userId === me.id && <span className="text-[11px] text-fg-3">(you)</span>}</span>
                    <span role="cell" className="truncate text-xs text-fg-2 max-md:hidden">{m.email}</span>
                    <span role="cell">{isAdmin ? (
                      <ChoiceMenu label={`Role of ${m.name}`} value={m.role} onChange={(role) => mut.setRole.mutate({ userId: m.userId, role }, { onSuccess: () => toast.success('Role updated'), onError: fail })}
                        choices={[{ value: 'ADMIN', text: 'Admin', label: <span>Admin</span> }, { value: 'MEMBER', text: 'Member', label: <span>Member</span> }]}
                        trigger={<button aria-label={`Role of ${m.name}: ${m.role === 'ADMIN' ? 'Admin' : 'Member'}`} className="t-hover rounded-xs px-2 py-1 hover:bg-hover">{m.role === 'ADMIN' ? 'Admin' : 'Member'}</button>} />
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
