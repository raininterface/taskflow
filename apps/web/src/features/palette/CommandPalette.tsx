import { useEffect, useId, useMemo, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import * as Dialog from '@radix-ui/react-dialog';
import { CheckSquare, FolderKanban, LayoutGrid, ListTodo, Plus, Search, Settings, Users } from 'lucide-react';
import { StatusIcon } from '../../components/pixel.tsx';
import { useTasks } from '../../lib/queries.ts';
import { useComposer } from '../tasks/Composer.tsx';

interface Cmd { id: string; label: string; hint?: string; icon: React.ReactNode; run: () => void }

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
      { id: 'new-task', label: 'New task', hint: 'Create', icon: <Plus size={15} />, run: () => { onOpenChange(false); composer.open(); } },
      { id: 'go-overview', label: 'Go to Overview', icon: <LayoutGrid size={15} />, run: go('/') },
      { id: 'go-my', label: 'Go to My tasks', icon: <CheckSquare size={15} />, run: go('/my-tasks') },
      { id: 'go-all', label: 'Go to All tasks', icon: <ListTodo size={15} />, run: go('/tasks') },
      { id: 'go-projects', label: 'Go to Projects', icon: <FolderKanban size={15} />, run: go('/projects') },
      { id: 'go-team', label: 'Go to Team', icon: <Users size={15} />, run: go('/team') },
      { id: 'go-settings', label: 'Go to Settings', icon: <Settings size={15} />, run: go('/settings') },
    ];
    const needle = q.trim().toLowerCase();
    const filtered = needle ? base.filter((c) => c.label.toLowerCase().includes(needle)) : base;
    const found: Cmd[] = needle ? (tasks.data?.items.slice(0, 8) ?? []).map((t) => ({
      id: `task-${t.id}`, label: t.title, hint: t.key, icon: <StatusIcon status={t.status} size={15} />,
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

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="palette-anim fixed inset-0 z-50 bg-black/60" />
        <Dialog.Content aria-describedby={undefined} className="palette-anim fixed left-1/2 top-[14vh] z-50 w-[calc(100vw-24px)] max-w-xl -translate-x-1/2 overflow-hidden rounded-lg border border-line-strong bg-float shadow-float">
          <Dialog.Title className="sr-only">Command palette</Dialog.Title>
          <div className="flex items-center gap-2.5 border-b border-line px-4">
            <Search size={16} className="text-fg-3" aria-hidden="true" />
            <input
              autoFocus role="combobox" aria-expanded="true" aria-controls={listId} aria-activedescendant={commands[active] ? `${listId}-${commands[active]!.id}` : undefined}
              aria-label="Search tasks and commands" placeholder="Search tasks or type a command…" value={q} onKeyDown={onKey}
              onChange={(e) => { setQ(e.target.value); setActive(0); }} className="h-12 flex-1 bg-transparent text-sm outline-none placeholder:text-fg-3"
            />
            <kbd className="rounded-xs border border-line px-1.5 font-sans text-[11px] text-fg-3">Esc</kbd>
          </div>
          <ul id={listId} role="listbox" aria-label="Results" className="max-h-80 overflow-y-auto p-2 scroll-thin [scrollbar-gutter:stable]">
            {commands.map((c, i) => (
              <li key={c.id} id={`${listId}-${c.id}`} role="option" aria-selected={i === active} onMouseMove={() => setActive(i)} onClick={c.run}
                className={`flex cursor-default items-center gap-2.5 rounded-sm px-2.5 py-2 text-[13px] ${i === active ? 'bg-selected' : ''}`}>
                <span className="text-fg-2">{c.icon}</span><span className="flex-1 truncate">{c.label}</span>{c.hint && <span className="font-mono text-[11px] text-fg-3">{c.hint}</span>}
              </li>
            ))}
            {commands.length === 0 && <li className="px-3 py-6 text-center text-xs text-fg-2">No results</li>}
          </ul>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
