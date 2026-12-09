import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ArrowRight, Calendar, Plus } from 'lucide-react';
import type { DashboardDto, ProjectDto, Status, TaskDto } from '@taskflow/shared';
import { STATUSES } from '@taskflow/shared';
import { PixelMark, ProjectMarker, STATUS_COLOR, STATUS_LABEL, StatusIcon } from '../../components/pixel.tsx';
import { Button } from '../../components/ui/button.tsx';
import { Avatar, EmptyState, ErrorState, Skeleton } from '../../components/ui/feedback.tsx';
import { errorMessage } from '../../lib/api.ts';
import { formatDate } from '../../lib/format.ts';
import { useDashboard, useMe, useProjects, useTasks } from '../../lib/queries.ts';
import { useComposer } from '../tasks/Composer.tsx';
import { ProjectDialog } from '../projects/ProjectsPages.tsx';

function Due({ task, today }: { task: TaskDto; today: string }) {
  if (!task.dueDate) return <span className="text-fg-3">No date</span>;
  if (task.overdue) return <span className="font-medium text-danger" data-overdue>{formatDate(task.dueDate)}<span className="sr-only">, overdue</span></span>;
  if (task.dueDate === today) return <span className="font-medium text-warning">Today</span>;
  return <time dateTime={task.dueDate}>{formatDate(task.dueDate)}</time>;
}

/** One task as a row: status, title, project, due date, assignee. The whole row opens the task. */
function TaskRow({ task, today }: { task: TaskDto; today: string }) {
  const loc = useLocation();
  return (
    <li className="t-hover px-host relative grid min-h-11 grid-cols-[16px_minmax(0,1fr)_auto_22px] items-center gap-3 border-b border-line px-4 py-2 text-[13px] last:border-b-0 hover:bg-hover sm:grid-cols-[16px_minmax(0,1fr)_minmax(0,160px)_64px_22px]">
      <StatusIcon status={task.status} size={14} />
      <span className="min-w-0">
        <Link to={`/tasks/${task.id}`} state={{ background: loc }} data-task-link className="block truncate rounded-xs text-fg after:absolute after:inset-0 after:content-['']">{task.title}</Link>
        <span className="mt-0.5 flex items-center gap-1.5 text-xs text-fg-3 sm:hidden"><ProjectMarker id={task.projectId} name={task.projectName} size={12} />{task.projectName}</span>
      </span>
      <span className="flex min-w-0 items-center gap-2 text-xs text-fg-2 max-sm:hidden"><ProjectMarker id={task.projectId} name={task.projectName} size={16} /><span className="truncate">{task.projectName}</span></span>
      <span className="tnum text-right text-xs text-fg-2"><Due task={task} today={today} /></span>
      {task.assignee ? <Avatar name={task.assignee.name} /> : <span className="size-[22px] rounded-full border border-dashed border-line-strong" title="Unassigned" aria-label="Unassigned" role="img" />}
    </li>
  );
}

function TaskSection({ id, title, count, tone, viewAll, tasks, today, empty, loading }: {
  id: string; title: string; count: number; tone?: 'danger'; viewAll: string; tasks: TaskDto[]; today: string; empty: React.ReactNode; loading?: boolean;
}) {
  return (
    <section aria-labelledby={id}>
      <div className="mb-2 flex h-7 items-center gap-2">
        <h2 id={id} className="text-sm font-medium">{title}</h2>
        <span className={`tnum rounded-xs px-1.5 text-xs leading-5 ${tone === 'danger' && count > 0 ? 'bg-danger/12 text-danger' : 'bg-white/[0.06] text-fg-2'}`}>{count}</span>
        <div className="grow" />
        {count > 0 && <Link to={viewAll} className="t-hover inline-flex items-center gap-1 rounded-xs text-xs text-fg-2 hover:text-fg">View all<span className="sr-only"> {title.toLowerCase()} tasks</span><ArrowRight size={12} aria-hidden="true" /></Link>}
      </div>
      <div className="overflow-hidden rounded-lg border border-line bg-white/[0.015]">
        {loading ? <div className="flex flex-col">{[0, 1].map((i) => <div key={i} className="flex h-11 items-center gap-3 border-b border-line px-4 last:border-b-0"><Skeleton className="size-3.5" /><Skeleton className="h-3 w-1/2" /></div>)}</div>
          : tasks.length ? <ul>{tasks.map((t) => <TaskRow key={t.id} task={t} today={today} />)}</ul>
          : <div className="flex min-h-11 items-center gap-2.5 px-4 py-3 text-[13px] text-fg-2">{empty}</div>}
      </div>
    </section>
  );
}

function StatusSummary({ d }: { d: DashboardDto }) {
  const pct = d.total ? Math.round((d.counts.DONE / d.total) * 100) : 0;
  return (
    <section aria-label="Task status" className="overflow-hidden rounded-lg border border-line bg-white/[0.015]">
      <div className="-mb-px -mr-px grid grid-cols-5 max-lg:grid-cols-3 max-sm:grid-cols-2">
        {STATUSES.map((s: Status) => (
          <Link key={s} to={`/tasks?status=${s}`} className="t-hover flex flex-col gap-2.5 border-b border-r border-line px-4 py-4 hover:bg-hover max-sm:last:col-span-2 max-sm:max-lg:last:col-span-2" data-testid={`count-${s}`}>
            <span className="flex items-center gap-2 text-xs text-fg-2"><PixelMark pattern={s} size={14} color={STATUS_COLOR[s]} showInactive={false} />{STATUS_LABEL[s]}</span>
            <span className="tnum text-[28px] font-medium leading-none tracking-tight" aria-label={`${d.counts[s]} ${STATUS_LABEL[s]}`}>{d.counts[s]}</span>
          </Link>
        ))}
      </div>
      <div className="flex items-center gap-3 border-t border-line px-4 py-3">
        <div role="progressbar" aria-label="Overall progress" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} className="flex h-1.5 flex-1 overflow-hidden rounded-full bg-white/[0.06]">
          {d.total > 0 && STATUSES.filter((s) => s !== 'TODO' && s !== 'BACKLOG').map((s) => <span key={s} className="h-full" style={{ width: `${(d.counts[s] / d.total) * 100}%`, background: STATUS_COLOR[s] }} />)}
        </div>
        <span className="tnum shrink-0 text-xs text-fg-2">{d.counts.DONE} of {d.total} done · {pct}%</span>
      </div>
    </section>
  );
}

function ProjectList({ items }: { items: ProjectDto[] }) {
  return (
    <section aria-labelledby="ov-projects">
      <div className="mb-2 flex h-7 items-center gap-2">
        <h2 id="ov-projects" className="text-sm font-medium">Projects</h2>
        <div className="grow" />
        <Link to="/projects" className="t-hover inline-flex items-center gap-1 rounded-xs text-xs text-fg-2 hover:text-fg">All projects<ArrowRight size={12} aria-hidden="true" /></Link>
      </div>
      <ul className="overflow-hidden rounded-lg border border-line bg-white/[0.015]">
        {items.map((p) => {
          const pct = p.taskCount ? Math.round((p.doneCount / p.taskCount) * 100) : 0;
          const open = p.taskCount - p.doneCount;
          return (
            <li key={p.id} className="border-b border-line last:border-b-0">
              <Link to={`/projects/${p.id}`} className="t-hover flex flex-col gap-2 px-4 py-3 hover:bg-hover">
                <span className="flex items-center gap-2.5 text-[13px]"><ProjectMarker id={p.id} name={p.name} size={18} /><span className="min-w-0 flex-1 truncate font-medium">{p.name}</span><span className="tnum text-xs text-fg-2">{open} open</span></span>
                <span className="flex items-center gap-2.5">
                  <span className="h-1 flex-1 overflow-hidden rounded-full bg-white/[0.06]"><span className="block h-full rounded-full bg-st-done" style={{ width: `${pct}%` }} /></span>
                  <span className="tnum w-9 text-right text-[11px] text-fg-3">{pct}%</span>
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

function Onboarding({ hasProjects }: { hasProjects: boolean }) {
  const composer = useComposer();
  const [creating, setCreating] = useState(false);
  const steps = hasProjects
    ? ['Create a task with the New task button', 'Assign it to a teammate', 'Set a due date so it shows up here']
    : ['Create a project for your team', 'Add tasks, assign them and set due dates', 'Track what is overdue, due soon and in progress here'];
  return (
    <div className="rounded-md border border-dashed border-line-strong">
      <EmptyState
        title={hasProjects ? 'No tasks yet' : 'Start with a project'}
        description={<>TaskFlow is a shared task board for your team: what to do, who does it, and by when.</>}
        action={
          <div className="flex flex-col items-center gap-5">
            <ol className="flex flex-col gap-2 text-left text-[13px] text-fg-2">
              {steps.map((s, i) => <li key={s} className="flex items-center gap-2.5"><span className="tnum grid size-5 place-items-center rounded-full border border-line-strong text-[11px] text-fg">{i + 1}</span>{s}</li>)}
            </ol>
            {hasProjects
              ? <Button variant="primary" onClick={() => composer.open()}><Plus size={15} aria-hidden="true" />Create a task</Button>
              : <Button variant="primary" onClick={() => setCreating(true)}><Plus size={15} aria-hidden="true" />Create a project</Button>}
          </div>
        }
      />
      {creating && <ProjectDialog open onOpenChange={setCreating} />}
    </div>
  );
}

function OverviewSkeleton() {
  return (
    <div aria-hidden="true">
      <Skeleton className="mb-6 h-[106px] rounded-md" />
      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="flex flex-col gap-8">{[0, 1].map((i) => <div key={i}><Skeleton className="mb-2 h-7 w-32" /><Skeleton className="h-[88px] rounded-md" /></div>)}</div>
        <div><Skeleton className="mb-2 h-7 w-24" /><Skeleton className="h-36 rounded-md" /></div>
      </div>
    </div>
  );
}

export function Overview() {
  const dash = useDashboard();
  const projects = useProjects();
  const inProgress = useTasks({ status: ['IN_PROGRESS'] });
  const me = useMe().data;
  const d = dash.data;
  const todayLabel = d ? new Date(`${d.today}T12:00:00Z`).toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', timeZone: 'UTC' }) : '';
  const projectItems = projects.data?.items ?? [];
  const active = (inProgress.data?.items ?? []).slice(0, 8);
  const dueToday = d ? d.dueSoon.filter((t) => t.dueDate === d.today).length : 0;

  return (
    <div>
      <header className="mb-6">
        <p className="mb-1 flex h-5 items-center gap-1.5 text-[13px] text-fg-2"><Calendar size={13} aria-hidden="true" />{todayLabel}</p>
        <h1 className="text-2xl font-semibold leading-tight tracking-tight">Welcome, {me?.name.split(' ')[0]}</h1>
        <p className="mt-1 h-5 text-[13px] text-fg-2">
          {d && (d.total === 0 ? 'Here is what needs you today, once your team adds tasks.'
            : `${d.overdueCount} overdue, ${dueToday} due today, ${d.dueSoonCount} due in the next 7 days.`)}
        </p>
      </header>

      {dash.isPending || projects.isPending ? <OverviewSkeleton />
        : dash.isError ? <ErrorState message={errorMessage(dash.error)} onRetry={() => void dash.refetch()} />
        : d!.total === 0 ? <Onboarding hasProjects={projectItems.length > 0} />
        : (
          <>
            <div className="mb-8"><StatusSummary d={d!} /></div>
            <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_340px]">
              <div className="flex min-w-0 flex-col gap-8">
                <TaskSection
                  id="ov-overdue" title="Overdue" tone="danger" count={d!.overdueCount} tasks={d!.overdue} today={d!.today} viewAll="/tasks?due=overdue"
                  empty={<><StatusIcon status="DONE" size={14} />Nothing overdue. Every deadline is on track.</>}
                />
                <TaskSection
                  id="ov-week" title="Due this week" count={d!.dueSoonCount} tasks={d!.dueSoon} today={d!.today} viewAll="/tasks?due=week"
                  empty={<>No deadlines in the next 7 days. Set due dates on tasks to plan the week.</>}
                />
                <TaskSection
                  id="ov-progress" title="In progress" count={d!.counts.IN_PROGRESS} tasks={active} today={d!.today} viewAll="/tasks?status=IN_PROGRESS" loading={inProgress.isPending}
                  empty={<>Nothing in progress. Move a task out of To do when someone starts on it.</>}
                />
              </div>
              <ProjectList items={projectItems} />
            </div>
          </>
        )}
    </div>
  );
}
