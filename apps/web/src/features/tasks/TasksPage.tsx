import { TaskWorkspace } from './TaskWorkspace.tsx';

export function TasksPage({ mode }: { mode: 'mine' | 'all' }) {
  return (
    <TaskWorkspace
      mine={mode === 'mine'}
      header={
        <>
          <h1 className="text-2xl font-semibold leading-tight tracking-tight">{mode === 'mine' ? 'My tasks' : 'All tasks'}</h1>
          <p className="mt-1 text-[13px] text-fg-2">{mode === 'mine' ? 'Everything assigned to you, across projects.' : 'Every task in the projects you belong to.'}</p>
        </>
      }
    />
  );
}
