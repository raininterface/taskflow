import { useEffect, useState } from 'react';
import { NavLink, Route, Routes, matchPath, useLocation, useNavigate } from 'react-router-dom';
import type { Location } from 'react-router-dom';
import { ChevronRight, CheckSquare, FolderKanban, LayoutGrid, ListTodo, LogOut, PanelLeft, Search, Settings as SettingsIcon, Users } from 'lucide-react';
import { PixelMark, ProjectMarker } from '../components/pixel.tsx';
import { Avatar } from '../components/ui/feedback.tsx';
import { IconButton } from '../components/ui/button.tsx';
import { ActionMenu } from '../components/ui/overlays.tsx';
import { useLogout, useMe, useProjects } from '../lib/queries.ts';
import { usePrefs } from '../lib/prefs.ts';
import { Overview } from '../features/overview/Overview.tsx';
import { TasksPage } from '../features/tasks/TasksPage.tsx';
import { ProjectsPage, ProjectPage } from '../features/projects/ProjectsPages.tsx';
import { TeamPage } from '../features/team/TeamPage.tsx';
import { SettingsPage } from '../features/settings/SettingsPage.tsx';
import { TaskPanel } from '../features/tasks/TaskPanel.tsx';
import { ComposerProvider } from '../features/tasks/Composer.tsx';
import { CommandPalette } from '../features/palette/CommandPalette.tsx';
import { useIsWide } from '../lib/useMedia.ts';

const NAV = [
  { to: '/', label: 'Overview', icon: LayoutGrid, end: true },
  { to: '/my-tasks', label: 'My tasks', icon: CheckSquare },
  { to: '/tasks', label: 'All tasks', icon: ListTodo, end: true },
  { to: '/projects', label: 'Projects', icon: FolderKanban, end: true },
  { to: '/team', label: 'Team', icon: Users },
];

function RailLink({ to, label, icon, expanded, end }: { to: string; label: string; icon: React.ReactNode; expanded: boolean; end?: boolean }) {
  return (
    <NavLink
      to={to} end={end} aria-label={label} title={expanded ? undefined : label}
      className={({ isActive }) => `t-hover flex h-[34px] items-center gap-3 rounded-[7px] text-[#a89da2] hover:bg-white/10 hover:text-[#f0eaed] ${expanded ? 'w-full px-2.5' : 'w-[34px] justify-center'} ${isActive ? 'bg-white/10 text-[#f0eaed]' : ''}`}
    >
      {icon}
      {expanded && <span className="truncate text-[13px]">{label}</span>}
    </NavLink>
  );
}

function Rail({ expanded, onSearch }: { expanded: boolean; onSearch: () => void }) {
  const projects = useProjects();
  const me = useMe().data;
  return (
    <aside aria-label="Primary" className={`hidden shrink-0 flex-col gap-1.5 py-2 transition-[width] duration-200 md:flex ${expanded ? 'w-[214px] px-2' : 'w-[58px] items-center'}`}>
      <div className={`mb-3 flex h-[34px] items-center gap-3 ${expanded ? 'px-1.5' : 'w-[34px] justify-center rounded-[7px] bg-[#0b0b0b]'}`}>
        <PixelMark pattern="logo" size={20} />
        {expanded && <strong className="text-sm">TaskFlow</strong>}
      </div>
      <button
        onClick={onSearch} aria-label="Search" title={expanded ? undefined : 'Search (Ctrl+K)'}
        className={`t-hover flex h-[34px] items-center gap-3 rounded-[7px] text-[#a89da2] hover:bg-white/10 hover:text-[#f0eaed] ${expanded ? 'w-full px-2.5' : 'w-[34px] justify-center'}`}
      >
        <Search size={17} aria-hidden="true" />{expanded && <span className="text-[13px]">Search</span>}
      </button>
      {NAV.map((n) => <RailLink key={n.to} to={n.to} end={n.end} label={n.label} expanded={expanded} icon={<n.icon size={17} aria-hidden="true" />} />)}
      <hr className={`my-2 border-0 border-t border-white/10 ${expanded ? 'w-full' : 'w-[26px]'}`} />
      <nav aria-label="Projects" className="flex min-h-0 flex-col gap-1.5 overflow-y-auto scroll-thin">
        {projects.data?.items.slice(0, 8).map((p) => (
          <RailLink key={p.id} to={`/projects/${p.id}`} label={p.name} expanded={expanded} icon={<ProjectMarker id={p.id} size={20} />} />
        ))}
      </nav>
      <div className="grow" />
      <RailLink to="/settings" label="Settings" expanded={expanded} icon={<SettingsIcon size={17} aria-hidden="true" />} />
      {me && (
        <NavLink to="/settings" aria-label="Profile" className={`flex items-center gap-3 rounded-[7px] ${expanded ? 'px-1.5 py-1' : 'justify-center py-1'}`}>
          <Avatar name={me.name} size={26} />{expanded && <span className="truncate text-[13px] text-[#a89da2]">{me.name}</span>}
        </NavLink>
      )}
    </aside>
  );
}

function MobileNav({ onSearch }: { onSearch: () => void }) {
  const items = [NAV[0]!, NAV[1]!, NAV[2]!, NAV[3]!];
  return (
    <nav aria-label="Primary" className="flex shrink-0 items-stretch justify-around border-t border-line bg-shell md:hidden">
      {items.map((n) => (
        <NavLink key={n.to} to={n.to} end={n.end} className={({ isActive }) => `flex h-14 min-w-14 flex-1 flex-col items-center justify-center gap-0.5 text-[11px] ${isActive ? 'text-fg' : 'text-[#a89da2]'}`}>
          <n.icon size={18} aria-hidden="true" />{n.label}
        </NavLink>
      ))}
      <button onClick={onSearch} className="flex h-14 min-w-14 flex-1 flex-col items-center justify-center gap-0.5 text-[11px] text-[#a89da2]"><Search size={18} aria-hidden="true" />Search</button>
    </nav>
  );
}

const TITLES: [string, string[]][] = [
  ['/', ['Overview']], ['/my-tasks', ['My tasks']], ['/tasks', ['All tasks']], ['/projects', ['Projects']],
  ['/team', ['Team']], ['/settings', ['Settings']],
];

function Breadcrumb({ pathname }: { pathname: string }) {
  const projects = useProjects();
  const proj = matchPath('/projects/:projectId', pathname);
  const found = TITLES.find(([p]) => matchPath({ path: p, end: true }, pathname));
  const name = proj ? projects.data?.items.find((p) => p.id === proj.params.projectId)?.name ?? 'Project' : found?.[1][0] ?? '';
  return (
    <nav aria-label="Breadcrumb" className="flex min-w-0 items-center gap-2 text-[13px] text-fg-2">
      <span className="max-md:hidden">Workspace</span><ChevronRight size={14} className="max-md:hidden" aria-hidden="true" />
      {proj && <><NavLink to="/projects" className="hover:text-fg">Projects</NavLink><span aria-hidden="true">/</span></>}
      <strong aria-current="page" className="truncate font-semibold text-fg">{name}</strong>
    </nav>
  );
}

export function Shell() {
  const location = useLocation();
  const nav = useNavigate();
  const me = useMe().data!;
  const logout = useLogout();
  const [prefs, setPrefs] = usePrefs();
  const [paletteOpen, setPaletteOpen] = useState(false);
  const wide = useIsWide();

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); setPaletteOpen((o) => !o); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const taskMatch = matchPath('/tasks/:taskId', location.pathname);
  const background = (location.state as { background?: Location } | null)?.background;
  const mainLocation: Location | undefined = taskMatch ? (background ?? ({ ...location, pathname: '/tasks', search: '', state: null, key: 'bg' } as Location)) : undefined;

  return (
    <ComposerProvider>
      <div className="flex h-full flex-col bg-canvas p-1.5">
        <div className="flex min-h-0 flex-1 gap-[5px] rounded-[11px] bg-shell p-[5px]">
          <Rail expanded={prefs.railExpanded} onSearch={() => setPaletteOpen(true)} />
          <section className="flex min-w-0 flex-1 flex-col overflow-hidden rounded-[9px] border border-[#2c2629] bg-surface">
            <header className="flex h-12 shrink-0 items-center gap-3 border-b border-line px-4 text-fg-2">
              <IconButton label={prefs.railExpanded ? 'Collapse navigation' : 'Expand navigation'} aria-expanded={prefs.railExpanded} className="max-md:hidden" onClick={() => setPrefs({ railExpanded: !prefs.railExpanded })}>
                <PanelLeft size={17} />
              </IconButton>
              <Breadcrumb pathname={mainLocation?.pathname ?? location.pathname} />
              <div className="grow" />
              <IconButton label="Search (Ctrl+K)" onClick={() => setPaletteOpen(true)}><Search size={17} /></IconButton>
              <ActionMenu
                label="Account" trigger={<button aria-label="Account menu" className="t-hover rounded-full"><Avatar name={me.name} size={26} /></button>}
                items={[
                  { label: 'Settings', icon: <SettingsIcon size={14} />, onSelect: () => nav('/settings') },
                  { label: 'Sign out', icon: <LogOut size={14} />, onSelect: () => logout.mutate(undefined, { onSettled: () => nav('/sign-in', { replace: true }) }) },
                ]}
              />
            </header>
            <div className="flex min-h-0 flex-1">
              <main id="main" className="min-w-0 flex-1 overflow-auto p-5 scroll-thin max-md:p-3">
                <Routes location={mainLocation ?? location}>
                  <Route path="/" element={<Overview />} />
                  <Route path="/my-tasks" element={<TasksPage mode="mine" />} />
                  <Route path="/tasks" element={<TasksPage mode="all" />} />
                  <Route path="/projects" element={<ProjectsPage />} />
                  <Route path="/projects/:projectId" element={<ProjectPage />} />
                  <Route path="/team" element={<TeamPage />} />
                  <Route path="/settings" element={<SettingsPage />} />
                  <Route path="*" element={<Overview />} />
                </Routes>
              </main>
              {taskMatch && <TaskPanel taskId={taskMatch.params.taskId!} background={background} inline={wide} />}
            </div>
          </section>
        </div>
        <MobileNav onSearch={() => setPaletteOpen(true)} />
      </div>
      <CommandPalette open={paletteOpen} onOpenChange={setPaletteOpen} />
    </ComposerProvider>
  );
}
