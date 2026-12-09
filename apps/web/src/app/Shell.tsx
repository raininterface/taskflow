import { memo, useCallback, useEffect, useEffectEvent, useMemo, useRef, useState } from 'react';
import { Link, NavLink, Route, Routes, matchPath, useLocation, useNavigate } from 'react-router-dom';
import type { Location } from 'react-router-dom';
import * as Dialog from '@radix-ui/react-dialog';
import {
  ChevronLeft, ChevronRight, ChevronsUpDown, FolderKanban, House, ListTodo, LogOut, Menu, Plus, Search,
  Settings as SettingsIcon, SquareCheck, Users, X,
} from 'lucide-react';
import { Brand, ProjectMarker } from '../components/pixel.tsx';
import { Avatar } from '../components/ui/feedback.tsx';
import { Button, IconButton } from '../components/ui/button.tsx';
import { ActionMenu, useReturnFocus, useTriggerIsInside } from '../components/ui/overlays.tsx';
import { useLogout, useMe, useProjects } from '../lib/queries.ts';
import { usePrefs } from '../lib/prefs.ts';
import { Overview } from '../features/overview/Overview.tsx';
import { TasksPage } from '../features/tasks/TasksPage.tsx';
import { ProjectDialog, ProjectsPage, ProjectPage } from '../features/projects/ProjectsPages.tsx';
import { TeamPage } from '../features/team/TeamPage.tsx';
import { SettingsPage } from '../features/settings/SettingsPage.tsx';
import { TaskPanel } from '../features/tasks/TaskPanel.tsx';
import { ComposerProvider, useComposer } from '../features/tasks/Composer.tsx';
import { CommandPalette } from '../features/palette/CommandPalette.tsx';
import { useIsWide } from '../lib/useMedia.ts';

const IS_MAC = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform);
const MOD = IS_MAC ? '⌘' : 'Ctrl ';

const NAV = [
  { to: '/', label: 'Overview', icon: House, end: true },
  { to: '/my-tasks', label: 'My tasks', icon: SquareCheck },
  { to: '/tasks', label: 'All tasks', icon: ListTodo, end: true },
  { to: '/projects', label: 'Projects', icon: FolderKanban, end: true },
  { to: '/team', label: 'Team', icon: Users },
];

const itemClass = (active: boolean) =>
  `t-hover group flex h-8 items-center gap-2.5 rounded-sm px-2 text-[13px] max-md:h-11 ${active ? 'bg-selected text-fg' : 'text-fg-2 hover:bg-hover hover:text-fg'}`;

function SideLink({ to, end, icon, children, onNavigate }: { to: string; end?: boolean; icon: React.ReactNode; children: React.ReactNode; onNavigate?: () => void }) {
  return (
    <NavLink to={to} end={end} onClick={onNavigate} className={({ isActive }) => itemClass(isActive)}>
      {({ isActive }) => (
        <>
          <span className={`grid size-4 shrink-0 place-items-center ${isActive ? 'text-accent' : 'text-fg-3 group-hover:text-fg-2'}`}>{icon}</span>
          {children}
        </>
      )}
    </NavLink>
  );
}

/** Sidebar content, shared by the desktop sidebar and the mobile drawer. */
function SidebarContent({ onSearch, onNavigate, headerAction }: { onSearch: () => void; onNavigate?: () => void; headerAction: React.ReactNode }) {
  const projects = useProjects();
  const me = useMe().data;
  const logout = useLogout();
  const nav = useNavigate();
  const [creating, setCreating] = useState(false);
  const items = projects.data?.items ?? [];
  return (
    <div className="flex h-full flex-col px-3 pb-3">
      <div className="flex h-14 shrink-0 items-center gap-2 pl-1 pt-2">
        <Link to="/" onClick={onNavigate} aria-label="TaskFlow, go to Overview" className="rounded-sm"><Brand size={22} /></Link>
        <div className="grow" />
        {headerAction}
      </div>
      <button
        type="button" onClick={onSearch} aria-label="Search" aria-keyshortcuts={IS_MAC ? 'Meta+K' : 'Control+K'}
        className="t-press mb-3 mt-2 flex h-8 items-center gap-2.5 rounded-sm border border-line bg-white/[0.03] px-2 text-[13px] text-fg-2 hover:border-line-strong hover:text-fg max-md:h-11"
      >
        <Search size={15} aria-hidden="true" className="text-fg-3" />Search
        <kbd className="ml-auto rounded-xs border border-line px-1.5 font-sans text-[11px] text-fg-3 max-md:hidden" aria-hidden="true">{MOD}K</kbd>
      </button>
      <nav aria-label="Primary" className="flex flex-col gap-px">
        {NAV.map((n) => <SideLink key={n.to} to={n.to} end={n.end} onNavigate={onNavigate} icon={<n.icon size={16} aria-hidden="true" />}>{n.label}</SideLink>)}
      </nav>
      <div className="mb-1 mt-6 flex h-6 items-center pl-2 pr-0.5">
        <span className="text-xs font-medium text-fg-3">Projects</span>
        <div className="grow" />
        <button type="button" aria-label="Add project" onClick={() => setCreating(true)} className="t-press grid size-6 place-items-center rounded-xs text-fg-3 hover:bg-hover hover:text-fg max-md:size-9">
          <Plus size={14} aria-hidden="true" />
        </button>
      </div>
      <nav aria-label="Projects" className="-mx-1 flex min-h-0 flex-col gap-px overflow-y-auto px-1 scroll-thin [scrollbar-gutter:stable]">
        {projects.isPending && [0, 1].map((i) => <div key={i} aria-hidden="true" className="flex h-8 items-center gap-2.5 px-2"><span className="size-4 rounded-xs bg-white/[0.06]" /><span className="h-2.5 w-24 rounded-xs bg-white/[0.06]" /></div>)}
        {items.map((p) => {
          const open = p.taskCount - p.doneCount;
          return (
            <SideLink key={p.id} to={`/projects/${p.id}`} onNavigate={onNavigate} icon={<ProjectMarker id={p.id} name={p.name} size={16} />}>
              <span className="min-w-0 flex-1 truncate">{p.name}</span>
              <span className="tnum text-xs text-fg-3" aria-hidden="true">{open || ''}</span>
              {open > 0 && <span className="sr-only">, {open} open task{open === 1 ? '' : 's'}</span>}
            </SideLink>
          );
        })}
        {!projects.isPending && items.length === 0 && <p className="px-2 py-1 text-xs text-fg-3">No projects yet.</p>}
      </nav>
      <div className="grow" />
      <div className="mt-3 flex flex-col gap-px border-t border-line pt-3">
        <SideLink to="/settings" onNavigate={onNavigate} icon={<SettingsIcon size={16} aria-hidden="true" />}>Settings</SideLink>
        {me && (
          <ActionMenu
            label="Account" side="top" align="start"
            trigger={
              <button type="button" aria-label="Account menu" className="t-press flex h-11 items-center gap-2.5 rounded-sm px-2 text-left hover:bg-hover data-[state=open]:bg-selected">
                <Avatar name={me.name} size={24} />
                <span className="min-w-0 flex-1 leading-tight">
                  <span className="block truncate text-[13px] text-fg">{me.name}</span>
                  <span className="block truncate text-[11px] text-fg-3">{me.email}</span>
                </span>
                <ChevronsUpDown size={14} className="shrink-0 text-fg-3" aria-hidden="true" />
              </button>
            }
            items={[
              { label: 'Settings', icon: <SettingsIcon size={14} />, onSelect: () => { onNavigate?.(); nav('/settings'); } },
              { label: 'Sign out', icon: <LogOut size={14} />, onSelect: () => logout.mutate(undefined, { onSettled: () => nav('/sign-in', { replace: true }) }) },
            ]}
          />
        )}
      </div>
      {creating && <ProjectDialog open onOpenChange={setCreating} />}
    </div>
  );
}

const TITLES: [string, string][] = [
  ['/', 'Overview'], ['/my-tasks', 'My tasks'], ['/tasks', 'All tasks'], ['/projects', 'Projects'], ['/team', 'Team'], ['/settings', 'Settings'],
];

function Breadcrumb({ pathname }: { pathname: string }) {
  const projects = useProjects();
  const proj = matchPath('/projects/:projectId', pathname);
  const found = TITLES.find(([p]) => matchPath({ path: p, end: true }, pathname));
  const project = proj ? projects.data?.items.find((p) => p.id === proj.params.projectId) : undefined;
  return (
    <nav aria-label="Breadcrumb" className="min-w-0">
      <ol className="flex min-w-0 items-center gap-1.5 text-[13px] text-fg-2">
        {proj && (
          <li className="flex items-center gap-1.5 max-sm:hidden">
            <Link to="/projects" className="t-hover rounded-xs hover:text-fg">Projects</Link>
            <ChevronRight size={14} className="text-fg-3" aria-hidden="true" />
          </li>
        )}
        <li className="flex min-w-0 items-center gap-2">
          {proj && <ProjectMarker id={proj.params.projectId!} name={project?.name} size={16} />}
          <span aria-current="page" className="truncate font-medium text-fg">{proj ? project?.name ?? 'Project' : found?.[1] ?? 'Overview'}</span>
        </li>
      </ol>
    </nav>
  );
}

/** Page-level primary action, shown on every page that lists tasks. */
function NewTaskButton({ projectId }: { projectId?: string }) {
  const composer = useComposer();
  return (
    <Button variant="primary" onClick={() => composer.open({ projectId })} className="max-sm:w-10 max-sm:px-0">
      <Plus size={15} aria-hidden="true" /><span className="max-sm:sr-only">New task</span>
    </Button>
  );
}

/** Memoised so toggling the sidebar (a Shell state change) does not re-render the whole page behind it. */
const MainRoutes = memo(function MainRoutes({ location }: { location: Location }) {
  return (
      <Routes location={location}>
        <Route path="/" element={<Overview />} />
        <Route path="/my-tasks" element={<TasksPage mode="mine" />} />
        <Route path="/tasks" element={<TasksPage mode="all" />} />
        <Route path="/projects" element={<ProjectsPage />} />
        <Route path="/projects/:projectId" element={<ProjectPage />} />
        <Route path="/team" element={<TeamPage />} />
        <Route path="/settings" element={<SettingsPage />} />
        <Route path="*" element={<Overview />} />
      </Routes>
  );
});

export function Shell() {
  const location = useLocation();
  const [prefs, setPrefs] = usePrefs();
  const [paletteOpen, setPaletteOpen] = useState(false);
  // The drawer is tied to the path it was opened on: any navigation closes it.
  const [drawerPath, setDrawerPath] = useState<string | null>(null);
  const drawerOpen = drawerPath === location.pathname;
  const setDrawerOpen = (o: boolean) => setDrawerPath(o ? location.pathname : null);
  const wide = useIsWide();
  const rootRef = useRef<HTMLDivElement>(null);
  const drawerOpenerRef = useRef<HTMLButtonElement>(null);
  const drawerFocus = useReturnFocus();
  const drawerGuard = useTriggerIsInside<HTMLDivElement>(useCallback((t: Element) => !!drawerOpenerRef.current?.contains(t), []));
  const open = prefs.sidebarOpen;

  /** Pointer toggles animate; keyboard toggles are instant (they are repeated and must feel immediate). */
  const toggleSidebar = (instant: boolean) => {
    const el = rootRef.current;
    if (instant && el) {
      el.dataset.instant = '';
      requestAnimationFrame(() => requestAnimationFrame(() => { delete el.dataset.instant; }));
    }
    setPrefs({ sidebarOpen: !prefs.sidebarOpen });
  };
  const onShortcutToggle = useEffectEvent(() => toggleSidebar(true));

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!(e.metaKey || e.ctrlKey) || e.altKey || e.shiftKey) return;
      const k = e.key.toLowerCase();
      if (k === 'k') { e.preventDefault(); setPaletteOpen((o) => !o); }
      else if (k === 'b' && window.matchMedia('(min-width: 768px)').matches) { e.preventDefault(); onShortcutToggle(); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const taskMatch = matchPath('/tasks/:taskId', location.pathname);
  const background = (location.state as { background?: Location } | null)?.background;
  const fallbackLocation = useMemo(() => ({ ...location, pathname: '/tasks', search: '', state: null, key: 'bg' }) as Location, [location]);
  const mainLocation: Location | undefined = taskMatch ? (background ?? fallbackLocation) : undefined;
  const pagePath = mainLocation?.pathname ?? location.pathname;
  const projectId = matchPath('/projects/:projectId', pagePath)?.params.projectId;
  const showNewTask = !['/projects', '/team', '/settings'].includes(pagePath);
  const openSearch = () => { setDrawerOpen(false); setPaletteOpen(true); };

  return (
    <ComposerProvider>
      <a href="#main" className="sr-only z-[90] rounded-sm bg-accent-solid px-3 py-2 text-canvas focus:not-sr-only focus:fixed focus:left-3 focus:top-3">Skip to content</a>
      <div ref={rootRef} data-sidebar={open ? 'open' : 'closed'} className="flex h-full bg-canvas">
        <div className="sidebar-slot hidden h-full shrink-0 overflow-hidden md:block">
          <aside aria-label="Sidebar" inert={!open} className="sidebar-inner h-full">
            <SidebarContent
              onSearch={openSearch}
              headerAction={null}
            />
          </aside>
        </div>

        <div className="relative flex min-w-0 flex-1 flex-col md:pt-2">
          {/* Minimal edge handle on the seam between sidebar and panel: it rides with the panel's left edge. */}
          <IconButton
            label={open ? 'Collapse sidebar' : 'Expand sidebar'} shortcut={`${MOD}B`} onClick={() => toggleSidebar(false)}
            className="absolute left-0 top-5 z-30 !size-6 -translate-x-1/2 !rounded-full border-line-strong bg-surface text-fg-3 hover:text-fg max-md:hidden"
          >
            <ChevronLeft size={14} aria-hidden="true" className={`transition-transform duration-[280ms] ease-[var(--ease-in-out)] [[data-instant]_&]:transition-none ${open ? '' : 'rotate-180'}`} />
          </IconButton>
          <div className="flex min-h-0 flex-1 flex-col overflow-hidden bg-surface md:rounded-tl-lg md:border-l md:border-t md:border-line">
            <header className="flex h-12 shrink-0 items-center gap-2 border-b border-line px-4 max-md:h-14 max-md:px-2">
              <IconButton ref={drawerOpenerRef} label="Open navigation" className="md:hidden" onClick={() => setDrawerOpen(true)}><Menu size={18} /></IconButton>
              <Breadcrumb pathname={pagePath} />
              <div className="grow" />
              <IconButton label="Search" className="md:hidden" onClick={() => setPaletteOpen(true)}><Search size={18} /></IconButton>
              {showNewTask && <NewTaskButton projectId={projectId} />}
            </header>
            <div className="flex min-h-0 flex-1">
              <main id="main" tabIndex={-1} className="min-w-0 flex-1 overflow-auto px-8 pb-12 pt-6 outline-none scroll-thin [scrollbar-gutter:stable] max-lg:px-6 max-md:px-4 max-md:pt-4">
                <MainRoutes location={mainLocation ?? location} />
              </main>
              {taskMatch && <TaskPanel taskId={taskMatch.params.taskId!} background={background} inline={wide} />}
            </div>
          </div>
        </div>
      </div>

      <Dialog.Root open={drawerOpen} onOpenChange={setDrawerOpen}>
        <Dialog.Portal>
          <Dialog.Overlay className="overlay-anim fixed inset-0 z-50 bg-black/60 md:hidden" />
          <Dialog.Content
            {...drawerGuard}
            aria-describedby={undefined}
            // Start on the current page's link rather than on an icon button (avoids a tooltip popping on open).
            onCloseAutoFocus={drawerFocus.onCloseAutoFocus}
            onOpenAutoFocus={(e) => { drawerFocus.onOpenAutoFocus(); const cur = (e.currentTarget as HTMLElement | null)?.querySelector<HTMLElement>('[aria-current="page"]'); if (cur) { e.preventDefault(); cur.focus(); } }}
            className="drawer-left fixed inset-y-0 left-0 z-50 w-[288px] max-w-[85vw] overscroll-contain border-r border-line bg-canvas pb-[env(safe-area-inset-bottom)] pt-[env(safe-area-inset-top)] shadow-float md:hidden">
            <Dialog.Title className="sr-only">Navigation</Dialog.Title>
            <SidebarContent
              onSearch={openSearch} onNavigate={() => setDrawerOpen(false)}
              headerAction={<Dialog.Close asChild><IconButton label="Close navigation"><X size={18} /></IconButton></Dialog.Close>}
            />
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
      <CommandPalette open={paletteOpen} onOpenChange={setPaletteOpen} />
    </ComposerProvider>
  );
}
