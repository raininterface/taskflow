import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import * as Dialog from '@radix-ui/react-dialog';
import { CheckSquare, CornerDownLeft, FolderKanban, LayoutGrid, ListTodo, Plus, Search, Settings, Users } from 'lucide-react';
import { StatusIcon } from '../../components/pixel.tsx';
import { useTasks } from '../../lib/queries.ts';
import { useComposer } from '../tasks/Composer.tsx';

interface Cmd { id: string; group: 'Actions' | 'Navigate' | 'Tasks'; label: string; hint?: string; icon: React.ReactNode; run: () => void }

export function CommandPalette({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  const nav = useNavigate();
  const loc = useLocation();
  const composer = useComposer();
  const [q, setQ] = useState('');
  const [debounced, setDebounced] = useState('');
  const [active, setActive] = useState(0);
  const listId = useId();

  useEffect(() => { if (!open) { setQ(''); setDebounced(''); setActive(0); } }, [open]);
  useEffect(() => { const t = window.setTimeout(() => setDebounced(q.trim()), 150); return () => window.clearTimeout(t); }, [q]);
  const tasks = useTasks({ search: debounced || undefined });

  const go = (to: string) => () => { onOpenChange(false); nav(to); };
  const commands: Cmd[] = useMemo(() => {
    const base: Cmd[] = [
      { id: 'new-task', group: 'Actions', label: 'New task', hint: 'Create', icon: <Plus size={15} />, run: () => { onOpenChange(false); composer.open(); } },
      { id: 'go-overview', group: 'Navigate', label: 'Go to Overview', icon: <LayoutGrid size={15} />, run: go('/') },
      { id: 'go-my', group: 'Navigate', label: 'Go to My tasks', icon: <CheckSquare size={15} />, run: go('/my-tasks') },
      { id: 'go-all', group: 'Navigate', label: 'Go to All tasks', icon: <ListTodo size={15} />, run: go('/tasks') },
      { id: 'go-projects', group: 'Navigate', label: 'Go to Projects', icon: <FolderKanban size={15} />, run: go('/projects') },
      { id: 'go-team', group: 'Navigate', label: 'Go to Team', icon: <Users size={15} />, run: go('/team') },
      { id: 'go-settings', group: 'Navigate', label: 'Go to Settings', icon: <Settings size={15} />, run: go('/settings') },
    ];
    const needle = q.trim().toLowerCase();
    const filtered = needle ? base.filter((c) => c.label.toLowerCase().includes(needle)) : base;
    const found: Cmd[] = needle ? (tasks.data?.items.slice(0, 8) ?? []).map((t) => ({
      id: `task-${t.id}`, group: 'Tasks', label: t.title, hint: t.key, icon: <StatusIcon status={t.status} size={15} />,
      run: () => { onOpenChange(false); nav(`/tasks/${t.id}`, { state: { background: loc } }); },
    })) : [];
    return [...filtered, ...found];
  }, [q, tasks.data, loc]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => setActive((a) => Math.min(a, Math.max(0, commands.length - 1))), [commands.length]);

  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); setActive((a) => (a + 1) % Math.max(1, commands.length)); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setActive((a) => (a - 1 + commands.length) % Math.max(1, commands.length)); }
    else if (e.key === 'Enter') { e.preventDefault(); commands[active]?.run(); }
  };

  const listRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const id = commands[active] ? `${listId}-${commands[active]!.id}` : '';
    if (id) listRef.current?.querySelector<HTMLElement>(`[id="${CSS.escape(id)}"]`)?.scrollIntoView({ block: 'nearest' });
  }, [active, commands, listId]);

  const groups = (['Actions', 'Navigate', 'Tasks'] as const)
    .map((g) => ({ name: g, items: commands.map((c, i) => ({ c, i })).filter((x) => x.c.group === g) }))
    .filter((g) => g.items.length > 0);

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        {/* Blurs the whole viewport (sidebar and top bar included). No animation: this opens hundreds of times a day. */}
        <Dialog.Overlay className="palette-anim fixed inset-0 z-50 bg-black/50 backdrop-blur-[6px]" />
        <Dialog.Content aria-describedby={undefined} className="palette-anim fixed left-1/2 top-[15vh] z-50 w-[calc(100vw-24px)] max-w-[640px] -translate-x-1/2 overflow-hidden rounded-xl border border-line-strong bg-float shadow-float outline-none">
          <Dialog.Title className="sr-only">Command palette</Dialog.Title>
          <div className="flex items-center gap-3 border-b border-line px-4">
            <Search size={17} className="shrink-0 text-fg-3" aria-hidden="true" />
            <input
              autoFocus role="combobox" aria-expanded="true" aria-controls={listId} aria-activedescendant={commands[active] ? `${listId}-${commands[active]!.id}` : undefined}
              aria-label="Search tasks and commands" placeholder="Search tasks or type a command…" value={q} onKeyDown={onKey}
              onChange={(e) => { setQ(e.target.value); setActive(0); }} className="h-14 min-w-0 flex-1 bg-transparent text-[15px] outline-none placeholder:text-fg-3"
            />
            <kbd className="rounded-xs border border-line px-1.5 py-0.5 font-sans text-[11px] text-fg-3">Esc</kbd>
          </div>
          <div ref={listRef} id={listId} role="listbox" aria-label="Results" className="max-h-[min(420px,55vh)] overflow-y-auto p-2 scroll-thin [scrollbar-gutter:stable]">
            {groups.map((g) => (
              <div key={g.name} role="group" aria-labelledby={`${listId}-g-${g.name}`} className="mb-1 last:mb-0">
                <div id={`${listId}-g-${g.name}`} className="px-2.5 pb-1 pt-2 text-[11px] font-medium uppercase tracking-wider text-fg-3">{g.name}</div>
                {g.items.map(({ c, i }) => (
                  <div key={c.id} id={`${listId}-${c.id}`} role="option" aria-selected={i === active} onMouseMove={() => setActive(i)} onClick={c.run}
                    className={`flex h-10 cursor-default items-center gap-3 rounded-md px-2.5 text-[13px] ${i === active ? 'bg-selected text-fg' : 'text-fg'}`}>
                    <span className={`grid size-6 shrink-0 place-items-center rounded-sm border ${i === active ? 'border-line-strong bg-white/[0.06] text-fg' : 'border-line text-fg-2'}`}>{c.icon}</span>
                    <span className="min-w-0 flex-1 truncate">{c.label}</span>
                    {c.hint && <span className="font-mono text-[11px] text-fg-3">{c.hint}</span>}
                    {i === active && <CornerDownLeft size={13} className="shrink-0 text-fg-3" aria-hidden="true" />}
                  </div>
                ))}
              </div>
            ))}
            {commands.length === 0 && <div className="px-3 py-8 text-center text-[13px] text-fg-2">No results for “{q.trim()}”</div>}
          </div>
          <div className="flex items-center gap-4 border-t border-line px-4 py-2.5 text-[11px] text-fg-3" aria-hidden="true">
            <span className="flex items-center gap-1.5"><kbd className="rounded-xs border border-line px-1 font-sans">↑</kbd><kbd className="rounded-xs border border-line px-1 font-sans">↓</kbd>Navigate</span>
            <span className="flex items-center gap-1.5"><kbd className="rounded-xs border border-line px-1 font-sans">↵</kbd>Open</span>
            <span className="ml-auto">Search tasks by title</span>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
