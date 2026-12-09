import type { ReactNode } from 'react';
import * as Dropdown from '@radix-ui/react-dropdown-menu';
import { Check, ChevronDown, Filter, X } from 'lucide-react';
import { PRIORITIES, STATUSES, DUE_FILTERS } from '@taskflow/shared';
import { PRIORITY_LABEL, PriorityIcon, STATUS_LABEL, StatusIcon } from '../../components/pixel.tsx';
import { Button } from '../../components/ui/button.tsx';
import { SearchInput } from '../../components/ui/fields.tsx';
import type { FilterKey } from './useTaskFilters.ts';

interface Opt { value: string; label: ReactNode; text: string }

function MultiFilter({ label, icon, options, selected, onChange }: {
  label: string; icon?: ReactNode; options: Opt[]; selected: string[]; onChange: (v: string[]) => void;
}) {
  return (
    <Dropdown.Root>
      <Dropdown.Trigger asChild>
        <button
          aria-label={`${label} filter${selected.length ? `, ${selected.length} selected` : ''}`}
          className={`t-hover t-press inline-flex h-8 items-center gap-1.5 rounded-sm border px-2.5 text-xs hover:bg-hover ${selected.length ? 'border-focus/60 bg-focus/10 text-fg' : 'border-line-strong bg-raised text-fg'}`}
        >
          {icon}{label}{selected.length > 0 && <span className="rounded-xs bg-selected px-1 text-[11px]">{selected.length}</span>}<ChevronDown size={13} aria-hidden="true" />
        </button>
      </Dropdown.Trigger>
      <Dropdown.Portal>
        <Dropdown.Content align="start" sideOffset={4} className="menu-anim z-[70] min-w-48 rounded-md border border-line-strong bg-raised p-1 shadow-xl">
          {options.map((o) => (
            <Dropdown.CheckboxItem
              key={o.value} aria-label={o.text} checked={selected.includes(o.value)}
              onSelect={(e) => e.preventDefault()}
              onCheckedChange={(c) => onChange(c ? [...selected, o.value] : selected.filter((v) => v !== o.value))}
              className="flex cursor-default items-center gap-2 rounded-xs px-2 py-1.5 text-[13px] outline-none data-[highlighted]:bg-selected"
            >
              <span className="flex flex-1 items-center gap-2">{o.label}</span>
              <Dropdown.ItemIndicator><Check size={14} /></Dropdown.ItemIndicator>
            </Dropdown.CheckboxItem>
          ))}
        </Dropdown.Content>
      </Dropdown.Portal>
    </Dropdown.Root>
  );
}

const DUE_LABEL: Record<string, string> = { overdue: 'Overdue', today: 'Due today', week: 'Next 7 days', none: 'No due date' };

export function FilterBar({ values, setFilter, q, setQ, active, clear, members, projects, mineOnly }: {
  values: Record<FilterKey, string[]>; setFilter: (k: FilterKey, v: string[]) => void; q: string; setQ: (v: string) => void;
  active: number; clear: () => void; members: { id: string; name: string }[]; projects?: { id: string; name: string }[]; mineOnly?: boolean;
}) {
  const t = (s: string) => <span>{s}</span>;
  return (
    <div role="search" aria-label="Filter tasks" className="mb-4 flex flex-wrap items-center gap-2">
      <MultiFilter label="Status" icon={<Filter size={13} aria-hidden="true" />} selected={values.status} onChange={(v) => setFilter('status', v)}
        options={STATUSES.map((s) => ({ value: s, text: STATUS_LABEL[s], label: <StatusIcon status={s} size={14} withLabel /> }))} />
      <MultiFilter label="Priority" selected={values.priority} onChange={(v) => setFilter('priority', v)}
        options={PRIORITIES.map((p) => ({ value: p, text: PRIORITY_LABEL[p], label: <PriorityIcon priority={p} withLabel /> }))} />
      {!mineOnly && (
        <MultiFilter label="Assignee" selected={values.assignee} onChange={(v) => setFilter('assignee', v)}
          options={[{ value: 'me', text: 'Me', label: t('Me') }, { value: 'none', text: 'Unassigned', label: t('Unassigned') },
            ...members.map((m) => ({ value: m.id, text: m.name, label: t(m.name) }))]} />
      )}
      <MultiFilter label="Due date" selected={values.due} onChange={(v) => setFilter('due', v)}
        options={DUE_FILTERS.map((d) => ({ value: d, text: DUE_LABEL[d]!, label: t(DUE_LABEL[d]!) }))} />
      {projects && projects.length > 1 && (
        <MultiFilter label="Project" selected={values.project} onChange={(v) => setFilter('project', v)}
          options={projects.map((p) => ({ value: p.id, text: p.name, label: t(p.name) }))} />
      )}
      {active > 0 && <Button variant="ghost" size="sm" onClick={clear}><X size={13} aria-hidden="true" />Clear filters</Button>}
      <div className="ml-auto w-52 max-sm:w-full"><SearchInput value={q} onChange={setQ} /></div>
    </div>
  );
}
