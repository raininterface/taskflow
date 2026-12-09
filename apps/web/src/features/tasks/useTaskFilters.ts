import { useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import type { TaskFilters } from '../../lib/queries.ts';
import { usePrefs } from '../../lib/prefs.ts';
import type { View } from '../../lib/prefs.ts';

const csv = (v: string | null) => (v ? v.split(',').filter(Boolean) : []);
export type FilterKey = 'status' | 'priority' | 'assignee' | 'due' | 'project';

/** Filters live in the URL query string so views are shareable and survive reloads. */
export function useTaskFilters(scope: { projectId?: string; mine?: boolean }) {
  const [sp, setSp] = useSearchParams();
  const [prefs] = usePrefs();
  const urlQ = sp.get('q') ?? '';
  const [q, setQ] = useState(urlQ);

  useEffect(() => setQ(urlQ), [urlQ]);
  useEffect(() => {
    if (q.trim() === urlQ.trim()) return;
    const t = window.setTimeout(() => {
      setSp((p) => { const n = new URLSearchParams(p); if (q.trim()) n.set('q', q); else n.delete('q'); return n; }, { replace: true });
    }, 150);
    return () => window.clearTimeout(t);
  }, [q, urlQ, setSp]);

  const status = csv(sp.get('status')), priority = csv(sp.get('priority')), assignee = csv(sp.get('assignee')),
    due = csv(sp.get('due')), project = csv(sp.get('project'));

  const filters: TaskFilters = useMemo(() => ({
    search: urlQ.trim() || undefined, status, priority, due,
    assignee: scope.mine ? ['me'] : assignee,
    projectId: scope.projectId ? [scope.projectId] : project,
  }), [urlQ, sp, scope.projectId, scope.mine]); // eslint-disable-line react-hooks/exhaustive-deps

  const setFilter = useCallback((key: FilterKey, values: string[]) => {
    setSp((p) => { const n = new URLSearchParams(p); if (values.length) n.set(key, values.join(',')); else n.delete(key); return n; }, { replace: true });
  }, [setSp]);

  const clear = useCallback(() => {
    setSp((p) => { const n = new URLSearchParams(); const v = p.get('view'); if (v) n.set('view', v); return n; }, { replace: true });
    setQ('');
  }, [setSp]);

  const view = (sp.get('view') as View | null) ?? prefs.defaultView;
  const setView = useCallback((v: View) => setSp((p) => { const n = new URLSearchParams(p); n.set('view', v); return n; }, { replace: true }), [setSp]);
  const active = status.length + priority.length + due.length + (scope.mine ? 0 : assignee.length) + (scope.projectId ? 0 : project.length) + (urlQ.trim() ? 1 : 0);

  return { filters, values: { status, priority, assignee, due, project }, q, setQ, setFilter, clear, view, setView, active };
}
