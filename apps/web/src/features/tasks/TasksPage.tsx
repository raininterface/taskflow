import { TaskWorkspace } from './TaskWorkspace.tsx';

export function TasksPage({ mode }: { mode: 'mine' | 'all' }) {
  return (
    <TaskWorkspace
      mine={mode === 'mine'}
      header={
        <>
          <h1 className="text-2xl font-semibold leading-tight tracking-tight">{mode === 'mine' ? 'My tasks' : 'All tasks'}</h1>
          <p className="text-xs text-fg-2">{mode === 'mine' ? 'Tasks assigned to you' : 'Tasks across your projects'}</p>
        </>
      }
    />
  );
}
