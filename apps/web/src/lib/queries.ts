import { keepPreviousData, useMutation, useMutationState, useQuery, useQueryClient } from '@tanstack/react-query';
import type {
  ActivityDto, CreateTaskInput, DashboardDto, MemberDto, Paginated, ProjectDto, Role, TaskDto, UpdateTaskInput, UserDto,
} from '@taskflow/shared';
import { api, resetCsrf, toQueryString } from './api.ts';

export interface TaskFilters {
  search?: string; status?: string[]; priority?: string[]; projectId?: string[]; assignee?: string[]; due?: string[];
}

export const keys = {
  me: ['me'] as const,
  projects: ['projects'] as const,
  project: (id: string) => ['project', id] as const,
  members: (id: string) => ['members', id] as const,
  tasks: (f: TaskFilters) => ['tasks', f] as const,
  task: (id: string) => ['task', id] as const,
  activity: (id: string) => ['activity', id] as const,
  dashboard: ['dashboard'] as const,
};

export const useMe = () =>
  useQuery({
    queryKey: keys.me,
    queryFn: async () => {
      try { return await api.get<UserDto>('/auth/me'); } catch (e) {
        if ((e as { status?: number }).status === 401) return null;
        throw e;
      }
    },
    staleTime: Infinity, retry: false,
  });

export function useLogin() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (v: { email: string; password: string }) => api.post<UserDto>('/auth/login', v),
    onSuccess: (u) => { resetCsrf(); qc.clear(); qc.setQueryData(keys.me, u); },
  });
}
export function useRegister() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (v: { name: string; email: string; password: string }) => api.post<UserDto>('/auth/register', v),
    onSuccess: (u) => { resetCsrf(); qc.clear(); qc.setQueryData(keys.me, u); },
  });
}
export function useLogout() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => api.post<void>('/auth/logout'),
    onSettled: () => { resetCsrf(); qc.clear(); qc.setQueryData(keys.me, null); },
  });
}
export function useUpdateProfile() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (v: { name?: string; email?: string }) => api.patch<UserDto>('/me', v),
    onSuccess: (u) => qc.setQueryData(keys.me, u),
  });
}

export const useProjects = () =>
  useQuery({ queryKey: keys.projects, queryFn: () => api.get<Paginated<ProjectDto>>('/projects?limit=100') });
export const useProject = (id: string | undefined) =>
  useQuery({ queryKey: keys.project(id ?? ''), queryFn: () => api.get<ProjectDto>(`/projects/${id}`), enabled: !!id, retry: false });
export const useMembers = (id: string | undefined) =>
  useQuery({ queryKey: keys.members(id ?? ''), queryFn: () => api.get<{ items: MemberDto[] }>(`/projects/${id}/members`), enabled: !!id });

export function useTasks(filters: TaskFilters) {
  return useQuery({
    queryKey: keys.tasks(filters),
    queryFn: () => api.get<Paginated<TaskDto>>(`/tasks${toQueryString({ ...filters, limit: 100 })}`),
    placeholderData: keepPreviousData,
  });
}
export const useTask = (id: string | undefined) =>
  useQuery({ queryKey: keys.task(id ?? ''), queryFn: () => api.get<TaskDto>(`/tasks/${id}`), enabled: !!id, retry: false });
export const useActivity = (id: string | undefined) =>
  useQuery({ queryKey: keys.activity(id ?? ''), queryFn: () => api.get<Paginated<ActivityDto>>(`/tasks/${id}/activity?limit=50`), enabled: !!id });
export const useDashboard = () => useQuery({ queryKey: keys.dashboard, queryFn: () => api.get<DashboardDto>('/dashboard') });

export function useInvalidateAll() {
  const qc = useQueryClient();
  return () => Promise.all([
    qc.invalidateQueries({ queryKey: ['tasks'] }), qc.invalidateQueries({ queryKey: ['task'] }),
    qc.invalidateQueries({ queryKey: ['activity'] }), qc.invalidateQueries({ queryKey: keys.dashboard }),
    qc.invalidateQueries({ queryKey: keys.projects }), qc.invalidateQueries({ queryKey: ['project'] }),
  ]);
}

export function useCreateTask() {
  const invalidate = useInvalidateAll();
  return useMutation({
    mutationFn: (v: CreateTaskInput | Record<string, unknown>) => api.post<TaskDto>('/tasks', v),
    onSettled: invalidate,
  });
}

/** Optimistic task update with rollback. Pending ids are exposed by usePendingTaskIds. */
export function useUpdateTask() {
  const qc = useQueryClient();
  const invalidate = useInvalidateAll();
  return useMutation({
    mutationKey: ['updateTask'],
    mutationFn: ({ id, patch }: { id: string; patch: UpdateTaskInput | Record<string, unknown> }) => api.patch<TaskDto>(`/tasks/${id}`, patch),
    onMutate: async ({ id, patch }) => {
      await qc.cancelQueries({ queryKey: ['tasks'] });
      await qc.cancelQueries({ queryKey: keys.task(id) });
      const lists = qc.getQueriesData<Paginated<TaskDto>>({ queryKey: ['tasks'] });
      const single = qc.getQueryData<TaskDto>(keys.task(id));
      const apply = (t: TaskDto): TaskDto => ({ ...t, ...(patch as Partial<TaskDto>) });
      for (const [key, data] of lists) {
        if (data) qc.setQueryData(key, { ...data, items: data.items.map((t) => (t.id === id ? apply(t) : t)) });
      }
      if (single) qc.setQueryData(keys.task(id), apply(single));
      return { lists, single };
    },
    onError: (_e, { id }, ctx) => {
      ctx?.lists.forEach(([key, data]) => qc.setQueryData(key, data));
      if (ctx?.single) qc.setQueryData(keys.task(id), ctx.single);
    },
    onSettled: invalidate,
  });
}

export const usePendingTaskIds = (): Set<string> => {
  const ids = useMutationState({
    filters: { mutationKey: ['updateTask'], status: 'pending' },
    select: (m) => (m.state.variables as { id: string }).id,
  });
  return new Set(ids);
};

export function useDeleteTask() {
  const invalidate = useInvalidateAll();
  return useMutation({ mutationFn: (id: string) => api.delete(`/tasks/${id}`), onSuccess: invalidate });
}

export function useSaveProject() {
  const invalidate = useInvalidateAll();
  return useMutation({
    mutationFn: ({ id, ...body }: { id?: string; name: string; description?: string | null; dueDate?: string | null }) =>
      id ? api.patch<ProjectDto>(`/projects/${id}`, body) : api.post<ProjectDto>('/projects', body),
    onSuccess: invalidate,
  });
}
export function useDeleteProject() {
  const invalidate = useInvalidateAll();
  return useMutation({ mutationFn: (id: string) => api.delete(`/projects/${id}`), onSuccess: invalidate });
}
export function useMemberMutations(projectId: string) {
  const qc = useQueryClient();
  const refresh = () => Promise.all([qc.invalidateQueries({ queryKey: keys.members(projectId) }), qc.invalidateQueries({ queryKey: keys.projects }), qc.invalidateQueries({ queryKey: ['tasks'] })]);
  return {
    add: useMutation({ mutationFn: (v: { email: string; role: Role }) => api.post<MemberDto>(`/projects/${projectId}/members`, v), onSuccess: refresh }),
    setRole: useMutation({ mutationFn: (v: { userId: string; role: Role }) => api.patch<MemberDto>(`/projects/${projectId}/members/${v.userId}`, { role: v.role }), onSuccess: refresh }),
    remove: useMutation({ mutationFn: (userId: string) => api.delete(`/projects/${projectId}/members/${userId}`), onSuccess: refresh }),
  };
}
