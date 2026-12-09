import { test, expect, signIn, db } from './helpers.ts';

test.describe('UX', () => {
  test('E-12 mobile: keyboard-operable status change without drag and drop, focus restored', async ({ page, world: w }) => {
    await signIn(page, 'alice@example.test');
    await page.goto('/tasks?view=list');
    // On mobile the primary navigation lives in a drawer opened from the top bar.
    await page.getByRole('button', { name: 'Open navigation' }).click();
    await expect(page.getByRole('dialog', { name: 'Navigation' }).getByRole('navigation', { name: 'Primary' })).toBeVisible();
    await page.getByRole('button', { name: 'Close navigation' }).click();
    await expect(page.getByRole('navigation', { name: 'Primary' })).toHaveCount(0);
    await expect(page.getByTestId('task-row').first()).toBeVisible();
    // Open the detail from the keyboard.
    const link = page.getByRole('link', { name: 'Someday task' });
    await link.focus();
    await page.keyboard.press('Enter');
    const panel = page.getByTestId('task-panel');
    await expect(panel.getByRole('heading', { name: 'Someday task' })).toBeVisible();
    // Change status through the menu (no DnD).
    await panel.getByRole('button', { name: 'Status: To do' }).focus();
    await page.keyboard.press('Enter');
    await page.getByRole('menuitemradio', { name: 'In progress' }).click();
    await expect(panel.getByRole('button', { name: 'Status: In progress' })).toBeVisible();
    await expect.poll(async () => (await db.task.findUniqueOrThrow({ where: { id: w.tasks.noDue!.id } })).status).toBe('IN_PROGRESS');
    // Close and verify focus returns to the opener, with the list preserved.
    await panel.getByRole('button', { name: 'Close task detail' }).click();
    await expect(panel).toHaveCount(0);
    await expect(page).toHaveURL(/\/tasks(\?view=list)?$/);
    await expect(link).toBeFocused();
    const box = await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth);
    expect(box).toBe(true);
  });
});

test('mobile board scrolls inside its container without global horizontal overflow', async ({ page, world: w }) => {
  await signIn(page, 'alice@example.test');
  await page.goto(`/projects/${w.projectA.id}?view=board`);
  await expect(page.getByTestId('column-TODO')).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
});
