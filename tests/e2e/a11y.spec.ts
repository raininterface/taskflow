import AxeBuilder from '@axe-core/playwright';
import { test, expect, signIn } from './helpers.ts';

// Additional accessibility checks (not part of the 60-case catalog): no serious/critical axe violations.
const pages = [
  ['overview', '/'], ['list', '/tasks'], ['team', '/team'], ['settings', '/settings'], ['projects', '/projects'],
] as const;

for (const [name, path] of pages) {
  test(`a11y: ${name} has no serious or critical axe violations`, async ({ page, world: _w }) => {
    await signIn(page, 'alice@example.test');
    await page.goto(path);
    await expect(page.getByRole('main')).toBeVisible();
    await page.waitForLoadState('networkidle');
    const r = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag22aa']).analyze();
    const bad = r.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical');
    expect(bad.map((v) => `${v.id}: ${v.nodes.slice(0, 2).map((n) => n.target.join(' ')).join(' | ')}`)).toEqual([]);
  });
}

test('a11y: board with detail panel and sign-in page', async ({ page, world: w }) => {
  await page.goto('/sign-in');
  let r = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze();
  expect(r.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical').map((v) => v.id)).toEqual([]);
  await signIn(page, 'alice@example.test');
  await page.goto(`/projects/${w.projectA.id}?view=board`);
  await page.getByRole('link', { name: 'Someday task' }).click();
  await expect(page.getByTestId('task-panel').getByRole('heading', { name: 'Someday task' })).toBeVisible();
  r = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag22aa']).analyze();
  expect(r.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical').map((v) => `${v.id}: ${v.nodes[0]?.target.join(' ')}`)).toEqual([]);
});
