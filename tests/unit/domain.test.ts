import { describe, expect, it } from 'vitest';
import {
  addDays, buildFilterSpec, can, countByStatus, isDueSoon, isOverdue, normalizeSearch, todayInParis,
} from '@taskflow/shared';
import type { Status } from '@taskflow/shared';

const TODAY = '2026-12-09';

describe('TASK-02 overdue rule', () => {
  it('U-07 an unfinished task due yesterday is overdue', () => {
    expect(isOverdue({ dueDate: '2026-12-08', status: 'TODO' }, TODAY)).toBe(true);
    expect(isOverdue({ dueDate: '2026-12-08', status: 'IN_PROGRESS' }, TODAY)).toBe(true);
  });
  it('U-08 a task due today is not overdue', () => {
    expect(isOverdue({ dueDate: TODAY, status: 'TODO' }, TODAY)).toBe(false);
  });
  it('U-09 DONE or undated tasks are never overdue', () => {
    expect(isOverdue({ dueDate: '2026-01-01', status: 'DONE' }, TODAY)).toBe(false);
    expect(isOverdue({ dueDate: null, status: 'TODO' }, TODAY)).toBe(false);
  });
  it('uses the Europe/Paris calendar day, not UTC', () => {
    expect(todayInParis(new Date('2026-12-08T23:30:00Z'))).toBe('2026-12-09');
    expect(todayInParis(new Date('2026-07-08T22:30:00Z'))).toBe('2026-07-09');
  });
});

describe('DASH-01 dashboard rules', () => {
  it('U-10 due-soon window includes today+7 and excludes today+8', () => {
    expect(addDays(TODAY, 7)).toBe('2026-12-16');
    expect(isDueSoon({ dueDate: '2026-12-16', status: 'TODO' }, TODAY)).toBe(true);
    expect(isDueSoon({ dueDate: '2026-12-17', status: 'TODO' }, TODAY)).toBe(false);
    expect(isDueSoon({ dueDate: TODAY, status: 'TODO' }, TODAY)).toBe(true);
    expect(isDueSoon({ dueDate: '2026-12-08', status: 'TODO' }, TODAY)).toBe(false);
    expect(isDueSoon({ dueDate: '2026-12-10', status: 'DONE' }, TODAY)).toBe(false);
  });
  it('U-11 aggregates every workflow status', () => {
    const s = (...v: Status[]) => v.map((status) => ({ status }));
    expect(countByStatus(s('BACKLOG', 'TODO', 'TODO', 'IN_PROGRESS', 'IN_REVIEW', 'DONE', 'DONE', 'DONE'))).toEqual({ BACKLOG: 1, TODO: 2, IN_PROGRESS: 1, IN_REVIEW: 1, DONE: 3 });
    expect(countByStatus([])).toEqual({ BACKLOG: 0, TODO: 0, IN_PROGRESS: 0, IN_REVIEW: 0, DONE: 0 });
  });
});

describe('SEARCH-01 filters', () => {
  it('U-12 ANDs families, ORs values and normalizes the search term', () => {
    const spec = buildFilterSpec({ search: '  LoGiN ', status: ['TODO', 'DONE', 'TODO'], priority: [], assignee: ['me'] });
    expect(spec.search).toBe('login');
    expect(spec.families).toEqual([
      { field: 'status', values: ['TODO', 'DONE'] },
      { field: 'assignee', values: ['me'] },
    ]);
    expect(normalizeSearch('   ')).toBeUndefined();
    expect(buildFilterSpec({ search: '   ' })).toEqual({ families: [] });
  });
});

describe('TEAM-01 permission matrix', () => {
  it('U-13 admin, member and outsider permissions', () => {
    const manage = ['project:update', 'project:delete', 'member:manage'] as const;
    const shared = ['project:read', 'member:list', 'task:read', 'task:write'] as const;
    for (const a of [...manage, ...shared]) expect(can('ADMIN', a), `admin ${a}`).toBe(true);
    for (const a of manage) expect(can('MEMBER', a), `member ${a}`).toBe(false);
    for (const a of shared) expect(can('MEMBER', a), `member ${a}`).toBe(true);
    for (const a of [...manage, ...shared]) expect(can(null, a), `outsider ${a}`).toBe(false);
  });
});
