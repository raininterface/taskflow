import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import type { Location } from 'react-router-dom';
import * as Dialog from '@radix-ui/react-dialog';
import * as Popover from '@radix-ui/react-popover';
import { Calendar, ChevronDown, CirclePlus, Link2, MoreHorizontal, Pencil, Trash2, UserRound, X } from 'lucide-react';
import { PRIORITIES } from '@taskflow/shared';
import type { ActivityDto, Priority, Status, TaskDto } from '@taskflow/shared';
import { PRIORITY_LABEL, PriorityIcon, ProjectMarker, STATUS_LABEL, StatusIcon } from '../../components/pixel.tsx';
import { Button, IconButton } from '../../components/ui/button.tsx';
import { Avatar, ErrorState, Skeleton, useToast } from '../../components/ui/feedback.tsx';
import { ActionMenu, ChoiceMenu, ConfirmDialog } from '../../components/ui/overlays.tsx';
import type { Choice } from '../../components/ui/overlays.tsx';
import { errorMessage } from '../../lib/api.ts';
import { formatDate, relativeTime } from '../../lib/format.ts';
import { useActivity, useDeleteTask, useMembers, useTask, useUpdateTask } from '../../lib/queries.ts';
import { DueDate, statusChoices } from './parts.tsx';

const priorityChoices: Choice<Priority>[] = PRIORITIES.map((p) => ({ value: p, text: PRIORITY_LABEL[p], label: <PriorityIcon priority={p} withLabel /> }));

function Property({ name, children }: { name: string; children: React.ReactNode }) {
  return (
    <div className="px-host grid min-h-10 grid-cols-[104px_minmax(0,1fr)] items-center border-b border-line px-3 text-[13px] last:border-b-0 max-md:min-h-11">
      <span className="text-fg-3">{name}</span>
      <div>{children}</div>
    </div>
  );
}
const valueBtn = 't-press flex min-h-8 w-full items-center gap-2 rounded-sm px-2 text-left hover:bg-hover disabled:opacity-60 data-[state=open]:bg-selected max-md:min-h-11';

function InlineEdit({ value, label, multiline, onSave, display, maxLength, required }: {
  value: string; label: string; multiline?: boolean; onSave: (v: string) => void; display: React.ReactNode; maxLength: number; required?: boolean;
}) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(value);
  const ref = useRef<HTMLInputElement & HTMLTextAreaElement>(null);
  useEffect(() => { if (editing) ref.current?.focus(); }, [editing]);
  const commit = () => { const v = draft.trim(); if (required && !v) return; if (v !== value) onSave(v); setEditing(false); };
  if (!editing) {
    return (
      <div className="group flex items-start gap-2">
        <div className="min-w-0 flex-1">{display}</div>
        <IconButton label={`Edit ${label.toLowerCase()}`} onClick={() => { setDraft(value); setEditing(true); }} className="size-7"><Pencil size={14} /></IconButton>
      </div>
    );
  }
  const common = { ref, value: draft, maxLength, 'aria-label': label, onChange: (e: React.ChangeEvent<HTMLInputElement & HTMLTextAreaElement>) => setDraft(e.target.value), className: 'w-full rounded-sm border border-line-strong bg-canvas px-3 py-2 text-sm' };
  return (
    <form onSubmit={(e) => { e.preventDefault(); commit(); }} onKeyDown={(e) => { if (e.key === 'Escape') { e.stopPropagation(); setEditing(false); } }} className="flex flex-col gap-2">
      {multiline ? <textarea rows={4} {...common} /> : <input {...common} />}
      <div className="flex gap-2">
        <Button type="submit" variant="primary" size="sm" disabled={required && !draft.trim()}>Save</Button>
        <Button size="sm" onClick={() => setEditing(false)}>Cancel</Button>
      </div>
    </form>
  );
}

function PopoverField({ label, trigger, children, onSave, onClear, disabled }: {
  label: string; trigger: React.ReactNode; children: React.ReactNode; onSave: () => void; onClear?: () => void; disabled?: boolean;
}) {
  const [open, setOpen] = useState(false);
  return (
    <Popover.Root open={open} onOpenChange={setOpen}>
      <Popover.Trigger asChild disabled={disabled}>{trigger}</Popover.Trigger>
      <Popover.Portal>
        <Popover.Content align="start" sideOffset={6} aria-label={label} className="menu-anim z-[70] w-64 rounded-lg border border-line-strong bg-float p-3 shadow-float">
          <form onSubmit={(e) => { e.preventDefault(); onSave(); setOpen(false); }} className="flex flex-col gap-3">
            {children}
            <div className="flex gap-2"><Button type="submit" variant="primary" size="sm">Save</Button>{onClear && <Button size="sm" onClick={() => { onClear(); setOpen(false); }}>Clear</Button>}</div>
          </form>
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}

function eventText(e: ActivityDto): { icon: React.ReactNode; text: React.ReactNode } {
  const m = e.metadata as Record<string, string | null>;
  switch (e.type) {
    case 'STATUS_CHANGED': return { icon: <StatusIcon status={m.to as Status} size={14} />, text: <>Status updated to <strong>{STATUS_LABEL[m.to as Status]}</strong></> };
    case 'PRIORITY_CHANGED': return { icon: <PriorityIcon priority={m.to as Priority} size={14} />, text: <>Priority set to <strong>{PRIORITY_LABEL[m.to as Priority]}</strong></> };
    case 'ASSIGNEE_CHANGED': return { icon: <UserRound size={14} className="text-fg-2" aria-hidden="true" />, text: m.to ? <>Assigned to <strong>{m.to}</strong></> : <>Unassigned</> };
    default: return { icon: <CirclePlus size={14} className="text-fg-2" aria-hidden="true" />, text: <>Created by <strong>{e.actor.name}</strong></> };
  }
}

function PanelBody({ task, onClose }: { task: TaskDto; onClose: () => void }) {
  const update = useUpdateTask();
  const del = useDeleteTask();
  const toast = useToast();
  const members = useMembers(task.projectId);
  const activity = useActivity(task.id);
  const [confirm, setConfirm] = useState(false);
  const [due, setDue] = useState(task.dueDate ?? '');
  const [labels, setLabels] = useState(task.labels.join(', '));
  useEffect(() => { setDue(task.dueDate ?? ''); setLabels(task.labels.join(', ')); }, [task.dueDate, task.labels]);

  const patch = (p: Record<string, unknown>, ok?: string) =>
    update.mutate({ id: task.id, patch: p }, { onSuccess: () => ok && toast.success(ok), onError: (e) => toast.error(errorMessage(e)) });
  const assigneeChoices: Choice<string>[] = [
    { value: 'none', text: 'Unassigned', label: <span className="text-fg-2">Unassigned</span> },
    ...(members.data?.items.map((m) => ({ value: m.userId, text: m.name, label: <span className="flex items-center gap-2"><Avatar name={m.name} size={18} />{m.name}</span> })) ?? []),
  ];

  return (
    <>
      <div className="flex h-12 shrink-0 items-center gap-1 border-b border-line pl-5 pr-3">
        <ProjectMarker id={task.projectId} name={task.projectName} size={16} />
        <span className="ml-2 truncate text-[13px] text-fg-2">{task.projectName}</span>
        <span className="ml-2 font-mono text-[11px] text-fg-3" data-testid="task-key">{task.key}</span>
        <div className="grow" />
        <IconButton label="Copy link" onClick={() => { void navigator.clipboard?.writeText(`${location.origin}/tasks/${task.id}`).then(() => toast.success('Link copied')); }}><Link2 size={16} /></IconButton>
        <ActionMenu label="Task actions" trigger={<IconButton label="Task actions"><MoreHorizontal size={16} /></IconButton>} items={[{ label: 'Delete task', icon: <Trash2 size={14} />, danger: true, onSelect: () => setConfirm(true) }]} />
        <IconButton label="Close task detail" onClick={onClose}><X size={16} /></IconButton>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain scroll-thin [scrollbar-gutter:stable]">
        <div className="px-5 pb-5 pt-6">
          <InlineEdit label="Title" value={task.title} maxLength={120} required onSave={(title) => patch({ title })}
            display={<h2 className="break-words text-[22px] font-semibold leading-tight tracking-tight">{task.title}</h2>} />
          <div className="mb-6 mt-2.5">
            <InlineEdit label="Description" value={task.description ?? ''} multiline maxLength={5000} onSave={(description) => patch({ description: description || null })}
              display={<p className="whitespace-pre-wrap break-words text-[13px] text-fg-2">{task.description || 'No description yet.'}</p>} />
          </div>
          <div className="overflow-hidden rounded-lg border border-line bg-white/[0.015]">
          <Property name="Status">
            <ChoiceMenu label="Status" choices={statusChoices} value={task.status} onChange={(status) => patch({ status })}
              trigger={<button className={valueBtn} aria-label={`Status: ${STATUS_LABEL[task.status]}`}><StatusIcon status={task.status} size={17} withLabel /><ChevronDown size={14} className="ml-auto text-fg-3" /></button>} />
          </Property>
          <Property name="Priority">
            <ChoiceMenu label="Priority" choices={priorityChoices} value={task.priority} onChange={(priority) => patch({ priority })}
              trigger={<button className={valueBtn} aria-label={`Priority: ${PRIORITY_LABEL[task.priority]}`}><PriorityIcon priority={task.priority} withLabel /><ChevronDown size={14} className="ml-auto text-fg-3" /></button>} />
          </Property>
          <Property name="Assignee">
            <ChoiceMenu label="Assignee" choices={assigneeChoices} value={task.assigneeId ?? 'none'} onChange={(v) => patch({ assigneeId: v === 'none' ? null : v })}
              trigger={<button className={valueBtn} aria-label={`Assignee: ${task.assignee?.name ?? 'Unassigned'}`}>{task.assignee ? <><Avatar name={task.assignee.name} size={20} />{task.assignee.name}</> : <span className="text-fg-2">Unassigned</span>}<ChevronDown size={14} className="ml-auto text-fg-3" /></button>} />
          </Property>
          <Property name="Project"><span className="flex min-h-8 items-center gap-2 px-2"><ProjectMarker id={task.projectId} name={task.projectName} size={16} /><span className="truncate">{task.projectName}</span></span></Property>
          <Property name="Due date">
            <PopoverField label="Due date" onSave={() => patch({ dueDate: due || null })} onClear={task.dueDate ? () => patch({ dueDate: null }) : undefined}
              trigger={<button className={valueBtn} aria-label={`Due date: ${task.dueDate ? formatDate(task.dueDate, true) : 'none'}`}>{task.dueDate ? <DueDate task={task} /> : <span className="flex items-center gap-1.5 text-fg-2"><Calendar size={14} />No due date</span>}<ChevronDown size={14} className="ml-auto text-fg-3" /></button>}>
              <input type="date" aria-label="Due date" value={due} onChange={(e) => setDue(e.target.value)} className="h-9 rounded-sm border border-line-strong bg-canvas px-2 text-sm focus-visible:border-fg-3 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-white/[0.07]" />
            </PopoverField>
          </Property>
          <Property name="Labels">
            <PopoverField label="Labels" onSave={() => patch({ labels: labels.split(',') })}
              trigger={<button className={valueBtn} aria-label="Edit labels">{task.labels.length ? <span className="flex flex-wrap gap-1">{task.labels.map((l) => <span key={l} className="rounded-xs border border-line bg-white/[0.04] px-1.5 py-0.5 text-[11px]">{l}</span>)}</span> : <span className="text-fg-2">No labels</span>}<ChevronDown size={14} className="ml-auto text-fg-3" /></button>}>
              <input aria-label="Labels (comma-separated)" placeholder="bug, backend" value={labels} onChange={(e) => setLabels(e.target.value)} className="h-9 rounded-sm border border-line-strong bg-canvas px-2 text-sm focus-visible:border-fg-3 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-white/[0.07]" />
              <p className="text-[11px] text-fg-3">Up to 5 labels, 24 characters each.</p>
            </PopoverField>
          </Property>
          </div>
          <p className="mt-3 text-[11px] text-fg-3">Updated <time dateTime={task.updatedAt}>{relativeTime(task.updatedAt)}</time></p>
        </div>
        <section aria-label="Activity" className="border-t border-line px-5 py-5">
          <h3 className="mb-4 flex items-center gap-2 text-[13px] font-medium">Activity{activity.data && <span className="tnum rounded-xs bg-white/[0.06] px-1.5 text-[11px] leading-5 text-fg-2">{activity.data.items.length}</span>}</h3>
          {activity.isPending ? <Skeleton className="h-16" /> : activity.isError ? <ErrorState message="Could not load activity." onRetry={() => void activity.refetch()} /> : (
            <ol className="relative flex flex-col gap-4 before:absolute before:bottom-2 before:left-[7px] before:top-2 before:w-px before:bg-line">
              {activity.data.items.length === 0 && <li className="text-xs text-fg-3">No activity yet.</li>}
              {activity.data.items.map((e) => { const { icon, text } = eventText(e); return (
                <li key={e.id} className="relative flex items-start gap-3 text-[13px] text-fg-2"><span className="grid size-[15px] shrink-0 place-items-center bg-surface py-0.5">{icon}</span><div>{text}<small className="mt-0.5 block text-[11px] text-fg-3">{relativeTime(e.createdAt)} · {e.actor.name}</small></div></li>
              ); })}
            </ol>
          )}
        </section>
      </div>
      <ConfirmDialog
        open={confirm} onOpenChange={setConfirm} title={`Delete ${task.key}?`} confirmLabel="Delete task" loading={del.isPending}
        description={<>“{task.title}” will be permanently deleted along with its activity.</>}
        onConfirm={() => del.mutate(task.id, { onSuccess: () => { toast.success(`${task.key} deleted`); setConfirm(false); onClose(); }, onError: (e) => { setConfirm(false); toast.error(errorMessage(e)); } })}
      />
    </>
  );
}

export function TaskPanel({ taskId, background, inline }: { taskId: string; background?: Location; inline: boolean }) {
  const nav = useNavigate();
  const task = useTask(taskId);
  // Restore focus to the card/row that opened the panel.
  const focusOpener = () => document.querySelector<HTMLElement>(`[data-task-id="${taskId}"] [data-task-link]`)?.focus();
  const close = () => {
    nav(background ? `${background.pathname}${background.search}` : '/tasks', { replace: false });
    if (inline) requestAnimationFrame(focusOpener);
  };
  const body = task.isPending ? <div className="p-5"><Skeleton className="mb-3 h-6 w-2/3" /><Skeleton className="h-32" /></div>
    : task.isError ? <div className="p-5"><ErrorState message={errorMessage(task.error)} onRetry={() => void task.refetch()} /><div className="text-center"><Button onClick={close}>Close</Button></div></div>
    : <PanelBody task={task.data} onClose={close} />;

  useEffect(() => {
    if (!inline) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape' && !document.querySelector('[role="menu"],[role="dialog"],[role="alertdialog"]')) close(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }); // eslint-disable-line react-hooks/exhaustive-deps

  if (inline) {
    return <aside aria-label="Task detail" data-testid="task-panel" className="panel-in flex w-[440px] shrink-0 flex-col border-l border-line bg-surface">{body}</aside>;
  }
  return (
    <Dialog.Root open onOpenChange={(o) => { if (!o) close(); }}>
      <Dialog.Portal>
        <Dialog.Overlay className="overlay-anim fixed inset-0 z-40 bg-black/50" />
        <Dialog.Content data-testid="task-panel" aria-describedby={undefined} onCloseAutoFocus={(e) => { e.preventDefault(); focusOpener(); }} className="drawer-right fixed inset-y-0 right-0 z-50 flex w-[480px] max-w-full flex-col overscroll-contain pb-[env(safe-area-inset-bottom)] border-l border-line-strong bg-surface shadow-float max-md:w-full">
          <Dialog.Title className="sr-only">Task detail</Dialog.Title>
          {body}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
