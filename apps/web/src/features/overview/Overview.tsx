import { Link, useLocation } from 'react-router-dom';
import { ChevronRight, Plus } from 'lucide-react';
import type { Status, TaskDto } from '@taskflow/shared';
import { STATUSES } from '@taskflow/shared';
import { PixelMark, ProjectMarker, STATUS_COLOR, STATUS_LABEL, StatusIcon } from '../../components/pixel.tsx';
import { Button } from '../../components/ui/button.tsx';
import { Avatar, EmptyState, ErrorState, Skeleton } from '../../components/ui/feedback.tsx';
import { errorMessage } from '../../lib/api.ts';
import { useDashboard, useMe, useProjects } from '../../lib/queries.ts';
import { useComposer } from '../tasks/Composer.tsx';
import { DueDate } from '../tasks/parts.tsx';

function TaskLine({ t }: { t: TaskDto }) {
  const loc = useLocation();
  return (
    <li className="flex items-center gap-2.5 border-b border-[#242424] px-4 py-3 text-[13px] last:border-b-0">
      <Link to={`/tasks/${t.id}`} state={{ background: loc }} className="min-w-0 flex-1 truncate hover:underline">{t.title}</Link>
      <span className="text-xs text-fg-2"><DueDate task={t} /></span>
      {t.assignee && <Avatar name={t.assignee.name} />}
    </li>
  );
}

function Panel({ title, count, children }: { title: string; count?: number; children: React.ReactNode }) {
  return (
    <section className="overflow-hidden rounded-md border border-line bg-[#151515]" aria-label={title}>
      <h2 className="border-b border-line px-4 py-3.5 text-sm font-medium">{title}{count !== undefined ? ` · ${count}` : ''}</h2>
      {children}
    </section>
  );
}

export function Overview() {
  const dash = useDashboard();
  const projects = useProjects();
  const me = useMe().data;
  const composer = useComposer();
  const todayLabel = dash.data ? new Date(`${dash.data.today}T12:00:00Z`).toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', timeZone: 'UTC' }) : '';
  return (
    <div>
      <div className="mb-5 flex items-center gap-3">
        <div><h1 className="text-2xl font-semibold leading-tight tracking-tight">Overview</h1><p className="text-xs text-fg-2">{todayLabel}{me ? ` · Welcome, ${me.name.split(' ')[0]}` : ''}</p></div>
        <div className="grow" />
        <Button variant="primary" onClick={() => composer.open()}><Plus size={15} aria-hidden="true" />New task</Button>
      </div>
      {dash.isPending ? <div className="grid grid-cols-3 gap-2.5">{[0, 1, 2].map((i) => <Skeleton key={i} className="h-24" />)}</div>
        : dash.isError ? <ErrorState message={errorMessage(dash.error)} onRetry={() => void dash.refetch()} />
        : (() => {
          const d = dash.data;
          const pct = d.total ? Math.round((d.counts.DONE / d.total) * 100) : 0;
          return (
            <>
              <div className="mb-4 grid grid-cols-3 gap-2.5 max-sm:grid-cols-1">
                {STATUSES.map((s: Status) => (
                  <div key={s} className="rounded-md border border-line bg-[#171717] p-4" data-testid={`count-${s}`}>
                    <div className="flex items-center gap-2 text-xs text-fg-2"><PixelMark pattern={s} size={18} color={STATUS_COLOR[s]} showInactive={false} />{STATUS_LABEL[s]}</div>
                    <div className="mt-2.5 text-[32px] font-medium leading-none tracking-tight" aria-label={`${d.counts[s]} ${STATUS_LABEL[s]}`}>{d.counts[s]}</div>
                  </div>
                ))}
              </div>
              <div className="mb-4 rounded-md border border-line bg-[#151515] p-4">
                <div className="flex items-center text-sm"><strong className="font-medium">Overall progress</strong><div className="grow" /><span className="text-xs text-fg-2">{d.counts.DONE} of {d.total} completed · {pct}%</span></div>
                <div role="progressbar" aria-label="Overall progress" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} className="mt-3 h-[5px] overflow-hidden rounded-xs bg-[#333]"><span className="block h-full bg-st-done" style={{ width: `${pct}%` }} /></div>
              </div>
              <div className="grid grid-cols-[1.25fr_1fr] gap-3.5 max-lg:grid-cols-1">
                <Panel title="Upcoming deadlines" count={d.dueSoonCount}>
                  {d.dueSoon.length ? <ul>{d.dueSoon.map((t) => <TaskLine key={t.id} t={t} />)}</ul> : <p className="px-4 py-3.5 text-xs text-fg-2">No deadlines in the next 7 days.</p>}
                </Panel>
                <Panel title="Projects">
                  {projects.data?.items.length ? (
                    <ul>{projects.data.items.map((p) => (
                      <li key={p.id} className="border-b border-[#242424] last:border-b-0">
                        <Link to={`/projects/${p.id}`} className="t-hover flex items-center gap-2.5 px-4 py-3 text-[13px] hover:bg-raised"><ProjectMarker id={p.id} size={20} /><span className="flex-1 truncate">{p.name}</span><span className="text-xs text-fg-2">{p.doneCount} / {p.taskCount}</span><ChevronRight size={14} className="text-fg-3" aria-hidden="true" /></Link>
                      </li>))}</ul>
                  ) : <EmptyState title="No projects yet" description="Create a project to start tracking work." action={<Link to="/projects" className="text-[13px] underline">Go to projects</Link>} />}
                </Panel>
                <Panel title="Overdue" count={d.overdueCount}>
                  {d.overdue.length ? <ul>{d.overdue.map((t) => <TaskLine key={t.id} t={t} />)}</ul>
                    : <div className="flex items-center gap-2.5 px-4 py-3.5 text-xs text-fg-2"><StatusIcon status="DONE" size={18} />You&apos;re up to date. No overdue tasks.</div>}
                </Panel>
              </div>
            </>
          );
        })()}
    </div>
  );
}
