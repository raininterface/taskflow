import type { Page } from '@playwright/test';
import { test, expect, signIn, db } from './helpers.ts';

const board = (projectId: string) => `/projects/${projectId}?view=board`;
const card = (page: Page, title: string) => page.getByTestId('task-card').filter({ hasText: title });

async function dragCard(page: Page, title: string, toColumn: string) {
  const from = await card(page, title).boundingBox();
  const to = await page.getByTestId(`column-${toColumn}`).boundingBox();
  if (!from || !to) throw new Error('drag geometry unavailable');
  await page.mouse.move(from.x + 30, from.y + 20);
  await page.mouse.down();
  await page.mouse.move(from.x + 40, from.y + 30, { steps: 3 });
  await page.mouse.move(to.x + to.width / 2, to.y + 120, { steps: 10 });
  await page.mouse.up();
}

test.describe('PROJ / TEAM', () => {
  test('E-04 create a project, find it in the navigation and open its board', async ({ page, world: _w }) => {
    await signIn(page, 'alice@example.test');
    await page.goto('/projects');
    await page.getByRole('button', { name: 'New project' }).click();
    await page.getByLabel('Name').fill('Delta launch');
    await page.getByLabel('Description').fill('Launch plan');
    await page.getByRole('button', { name: 'Create project' }).click();
    await expect(page.getByRole('heading', { name: 'Delta launch' })).toBeVisible();
    await expect(page.getByTestId('empty-state')).toContainText('No tasks yet');
    await expect(page.getByRole('navigation', { name: 'Projects' }).getByRole('link', { name: 'Delta launch' })).toBeVisible();
    const p = await db.project.findFirstOrThrow({ where: { name: 'Delta launch' }, include: { members: true } });
    expect(p.members).toHaveLength(1);
    expect(p.members[0]!.role).toBe('ADMIN');
  });

  test('E-05 an admin adds Bob by email and the list refreshes', async ({ page, world: w }) => {
    await signIn(page, 'alice@example.test');
    await page.goto('/team');
    await page.getByLabel('Project', { exact: true }).selectOption({ label: 'Alpha' });
    await page.getByRole('button', { name: 'Add member' }).click();
    await page.getByLabel('Email address').fill('dana@example.test');
    await page.getByRole('button', { name: 'Add member' }).last().click();
    await expect(page.getByTestId('member-row').filter({ hasText: 'Dana Outsider' })).toBeVisible();
    expect(await db.projectMember.count({ where: { projectId: w.projectA.id, userId: w.dana.id } })).toBe(1);
  });
});

test.describe('TASK', () => {
  test('E-06 the composer creates a task in the right column', async ({ page, world: w }) => {
    await signIn(page, 'alice@example.test');
    await page.goto(board(w.projectA.id));
    await page.getByTestId('column-IN_PROGRESS').getByRole('button', { name: /Add task/ }).click();
    await expect(page.getByLabel('Title')).toBeFocused();
    await expect(page.getByRole('dialog').getByLabel('Project')).toHaveValue(w.projectA.id);
    await expect(page.getByRole('dialog').getByLabel('Status')).toHaveValue('IN_PROGRESS');
    await page.getByLabel('Title').fill('Ship the composer');
    await page.getByRole('dialog').getByLabel('Priority').selectOption('HIGH');
    await page.getByRole('button', { name: 'Create task' }).click();
    await expect(page.getByTestId('toast-success')).toContainText('ALP-7 created');
    await expect(page.getByTestId('column-IN_PROGRESS').getByText('Ship the composer')).toBeVisible();
    const t = await db.task.findFirstOrThrow({ where: { title: 'Ship the composer' } });
    expect(t).toMatchObject({ status: 'IN_PROGRESS', priority: 'HIGH', projectId: w.projectA.id });
  });

  test('E-07 assigning Bob from the detail panel persists and updates the avatar', async ({ page, world: w }) => {
    await signIn(page, 'alice@example.test');
    await page.goto(board(w.projectA.id));
    await page.getByRole('link', { name: 'Someday task' }).click();
    const panel = page.getByTestId('task-panel');
    await expect(panel.getByRole('heading', { name: 'Someday task' })).toBeVisible();
    await panel.getByRole('button', { name: 'Assignee: Unassigned' }).click();
    await page.getByRole('menuitemradio', { name: 'Bob Member' }).click();
    await expect(panel.getByRole('button', { name: 'Assignee: Bob Member' })).toBeVisible();
    await expect(card(page, 'Someday task').getByRole('img', { name: 'Bob Member' })).toBeVisible();
    await expect(panel.getByText('Assigned to')).toBeVisible();
    expect((await db.task.findUniqueOrThrow({ where: { id: w.tasks.noDue!.id } })).assigneeId).toBe(w.bob.id);
  });

  test('E-08 drag and drop moves a task to In progress and survives a reload', async ({ page, world: w }) => {
    await signIn(page, 'alice@example.test');
    await page.goto(board(w.projectA.id));
    await expect(page.getByTestId('column-TODO').getByText('Someday task')).toBeVisible();
    await dragCard(page, 'Someday task', 'IN_PROGRESS');
    await expect(page.getByTestId('column-IN_PROGRESS').getByText('Someday task')).toBeVisible();
    await expect.poll(async () => (await db.task.findUniqueOrThrow({ where: { id: w.tasks.noDue!.id } })).status).toBe('IN_PROGRESS');
    await page.reload();
    await expect(page.getByTestId('column-IN_PROGRESS').getByText('Someday task')).toBeVisible();
    await expect(page.getByTestId('column-TODO').getByText('Someday task')).toHaveCount(0);
  });

  test('E-09 a failing PATCH rolls the move back and shows an error', async ({ page, world: w }) => {
    await signIn(page, 'alice@example.test');
    await page.route('**/api/tasks/*', (route) => (route.request().method() === 'PATCH'
      ? route.fulfill({ status: 500, contentType: 'application/json', body: JSON.stringify({ error: { code: 'INTERNAL', message: 'boom' } }) })
      : route.continue()));
    await page.goto(board(w.projectA.id));
    await dragCard(page, 'Someday task', 'IN_PROGRESS');
    await expect(page.getByTestId('toast-error')).toContainText('Could not move ALP-6');
    await expect(page.getByTestId('column-TODO').getByText('Someday task')).toBeVisible();
    await expect(page.getByTestId('column-IN_PROGRESS').getByText('Someday task')).toHaveCount(0);
    expect((await db.task.findUniqueOrThrow({ where: { id: w.tasks.noDue!.id } })).status).toBe('TODO');
  });

  test('E-11 cancelling a delete keeps the task, confirming removes it and refreshes the dashboard', async ({ page, world: w }) => {
    await signIn(page, 'alice@example.test');
    await page.goto('/');
    await expect(page.getByTestId('count-TODO')).toContainText('4');
    await page.goto(board(w.projectA.id));
    await page.getByRole('link', { name: 'Someday task' }).click();
    const panel = page.getByTestId('task-panel');
    await panel.getByRole('button', { name: 'Task actions' }).click();
    await page.getByRole('menuitem', { name: 'Delete task' }).click();
    const dialog = page.getByRole('alertdialog');
    await expect(dialog).toContainText('Someday task');
    await dialog.getByRole('button', { name: 'Cancel' }).click();
    expect(await db.task.count({ where: { id: w.tasks.noDue!.id } })).toBe(1);
    await expect(card(page, 'Someday task')).toBeVisible();
    await panel.getByRole('button', { name: 'Task actions' }).click();
    await page.getByRole('menuitem', { name: 'Delete task' }).click();
    await page.getByRole('alertdialog').getByRole('button', { name: 'Delete task' }).click();
    await expect(page.getByTestId('toast-success')).toContainText('deleted');
    await expect(card(page, 'Someday task')).toHaveCount(0);
    expect(await db.task.count({ where: { id: w.tasks.noDue!.id } })).toBe(0);
    await page.goto('/');
    await expect(page.getByTestId('count-TODO')).toContainText('3');
  });
});

test.describe('SEARCH', () => {
  test('E-10 combined search and filters produce an empty state, then reset', async ({ page, world: _w }) => {
    await signIn(page, 'alice@example.test');
    await page.goto('/tasks?view=list');
    await expect(page.getByTestId('task-row')).toHaveCount(6);
    await page.getByRole('searchbox', { name: 'Search tasks' }).fill('LOGIN');
    await expect(page.getByTestId('task-row')).toHaveCount(1);
    await expect(page).toHaveURL(/q=LOGIN/);
    await page.getByRole('button', { name: /Status filter/ }).click();
    await page.getByRole('menuitemcheckbox', { name: 'Done' }).click();
    await page.keyboard.press('Escape');
    await expect(page.getByTestId('empty-state')).toContainText('No tasks match your filters');
    await page.getByRole('button', { name: 'Clear filters' }).first().click();
    await expect(page.getByTestId('task-row')).toHaveCount(6);
    await expect(page.getByRole('searchbox', { name: 'Search tasks' })).toHaveValue('');
  });
});
