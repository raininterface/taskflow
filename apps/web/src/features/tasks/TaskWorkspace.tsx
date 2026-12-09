import { useMemo } from 'react';
import { matchPath, useLocation } from 'react-router-dom';
import { useQueries } from '@tanstack/react-query';
import { Columns3, List as ListIcon, Plus } from 'lucide-react';
import type { MemberDto, Status, TaskDto } from '@taskflow/shared';
import { Button } from '../../components/ui/button.tsx';
import { EmptyState, ErrorState, Skeleton, useToast } from '../../components/ui/feedback.tsx';
import { api, errorMessage } from '../../lib/api.ts';
import { keys, usePendingTaskIds, useProjects, useTasks, useUpdateTask } from '../../lib/queries.ts';
import { Board } from './Board.tsx';
import { FilterBar } from './FilterBar.tsx';
import { TaskList } from './List.tsx';
import { useComposer } from './Composer.tsx';
import { useTaskFilters } from './useTaskFilters.ts';

export function ViewSwitch({ view, setView }: { view: 'board' | 'list'; setView: (v: 'board' | 'list') => void }) {
  const item = (v: 'board' | 'list', label: string, icon: React.ReactNode) => (
    <button
      role="radio" aria-checked={view === v} onClick={() => setView(v)}
      className={`t-press inline-flex h-7 items-center gap-1.5 rounded-[6px] px-2.5 text-xs max-md:h-9 ${view === v ? 'bg-white/[0.09] text-fg' : 'text-fg-2 hover:text-fg'}`}
    >{icon}{label}</button>
  );
  return (
    <div role="radiogroup" aria-label="View" className="flex items-center gap-0.5 rounded-sm border border-line p-0.5">
      {item('board', 'Board', <Columns3 size={14} aria-hidden="true" />)}
      {item('list', 'List', <ListIcon size={14} aria-hidden="true" />)}
    </div>
  );
}

export function TaskWorkspace({ projectId, mine, header, toolbarExtra }: { projectId?: string; mine?: boolean; header?: React.ReactNode; toolbarExtra?: React.ReactNode }) {
  const f = useTaskFilters({ projectId, mine });
  const tasks = useTasks(f.filters);
  const projects = useProjects();
  const update = useUpdateTask();
  const pending = usePendingTaskIds();
  const toast = useToast();
  const composer = useComposer();
  const loc = useLocation();
  const selectedId = matchPath('/tasks/:taskId', loc.pathname)?.params.taskId;

  const projectIds = projectId ? [projectId] : (projects.data?.items.map((p) => p.id) ?? []);
  const memberQueries = useQueries({
    queries: projectIds.map((id) => ({ queryKey: keys.members(id), queryFn: () => api.get<{ items: MemberDto[] }>(`/projects/${id}/members`) })),
  });
  const members = useMemo(() => {
    const m = new Map<string, string>();
    for (const q of memberQueries) for (const u of q.data?.items ?? []) m.set(u.userId, u.name);
    return [...m].map(([id, name]) => ({ id, name }));
  }, [memberQueries]);

  const changeStatus = (t: TaskDto, status: Status) => {
    if (t.status === status) return;
    update.mutate({ id: t.id, patch: { status } }, {
      onError: (e) => toast.error(`Could not move ${t.key}. ${errorMessage(e)}`),
    });
  };
  const items = tasks.data?.items ?? [];
  const onAdd = (status: Status) => composer.open({ projectId, status });

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="mb-5 flex flex-wrap items-center gap-x-3 gap-y-3">
        <div className="min-w-0 flex-1">{header}</div>
        {toolbarExtra}
        <ViewSwitch view={f.view} setView={f.setView} />
      </div>
      <FilterBar
        values={f.values} setFilter={f.setFilter} q={f.q} setQ={f.setQ} active={f.active} clear={f.clear} members={members}
        projects={projectId ? undefined : (projects.data?.items ?? [])} mineOnly={mine}
      />
      {tasks.isPending ? (
        <div role="status" aria-label="Loading tasks">
          {f.view === 'board'
            ? <div data-board className="flex gap-3 overflow-hidden">{[0, 1, 2, 3, 4].map((i) => <Skeleton key={i} className="h-[320px] w-[300px] shrink-0 rounded-lg" />)}</div>
            : <div className="overflow-hidden rounded-md border border-line">{[0, 1, 2, 3, 4].map((i) => <div key={i} className="flex h-11 items-center gap-3 border-b border-line px-3 last:border-b-0"><Skeleton className="size-4" /><Skeleton className="h-3 w-1/3" /></div>)}</div>}
        </div>
      ) : tasks.isError ? (
        <ErrorState message={errorMessage(tasks.error)} onRetry={() => void tasks.refetch()} />
      ) : items.length === 0 && f.active > 0 ? (
        <EmptyState title="No tasks match your filters" description="Try a different search or remove some filters." action={<Button onClick={f.clear}>Clear filters</Button>} />
      ) : items.length === 0 ? (
        <EmptyState
          title={mine ? 'Nothing assigned to you' : 'No tasks yet'}
          description={mine ? 'When a teammate assigns you a task, it shows up here with its due date.' : 'Create a task, assign it to someone and set a due date. Your team sees it on the board right away.'}
          action={<Button variant="primary" onClick={() => composer.open({ projectId })}><Plus size={15} aria-hidden="true" />New task</Button>}
        />
      ) : f.view === 'board' ? (
        <Board tasks={items} selectedId={selectedId} pendingIds={pending} onStatus={changeStatus} onAdd={onAdd} />
      ) : (
        <TaskList tasks={items} selectedId={selectedId} pendingIds={pending} onStatus={changeStatus} onAdd={onAdd} />
      )}
    </div>
  );
}
