import { test, expect, signIn, db } from './helpers.ts';

test.describe('AUTH', () => {
  test('E-01 sign up through the UI then reach private pages', async ({ page, world: _w }) => {
    await page.goto('/sign-up');
    await page.getByLabel('Full name').fill('Eve Newcomer');
    await page.getByLabel('Email address').fill('eve@example.test');
    await page.getByLabel('Password').fill('a-very-long-password');
    await page.getByRole('button', { name: 'Create account' }).click();
    await expect(page).toHaveURL('/');
    // The home page greets the user (h1) and the breadcrumb names the page.
    await expect(page.getByRole('heading', { level: 1, name: 'Welcome, Eve' })).toBeVisible();
    await expect(page.getByRole('navigation', { name: 'Breadcrumb' })).toContainText('Overview');
    expect(await db.user.count({ where: { email: 'eve@example.test' } })).toBe(1);
    await page.goto('/my-tasks');
    await expect(page.getByRole('heading', { name: 'My tasks' })).toBeVisible();
  });

  test('client-side validation blocks a short password with an inline error', async ({ page, world: _w }) => {
    await page.goto('/sign-up');
    await page.getByLabel('Full name').fill('Eve');
    await page.getByLabel('Email address').fill('eve@example.test');
    await page.getByLabel('Password').fill('short');
    await page.getByRole('button', { name: 'Create account' }).click();
    await expect(page.getByText('Password must be at least 12 characters')).toBeVisible();
    expect(await db.user.count({ where: { email: 'eve@example.test' } })).toBe(0);
  });

  test('E-02 wrong credentials show a message and keep the login page', async ({ page, world: _w }) => {
    await page.goto('/sign-in');
    await page.getByLabel('Email address').fill('alice@example.test');
    await page.getByLabel('Password').fill('not-the-password-123');
    await page.getByRole('button', { name: 'Sign in' }).click();
    await expect(page.getByRole('alert').filter({ hasText: 'Invalid email or password' })).toBeVisible();
    await expect(page).toHaveURL(/\/sign-in$/);
  });

  test('E-03 reload keeps the session, logout redirects and protects private routes', async ({ page, world: _w }) => {
    await signIn(page, 'alice@example.test');
    await page.goto('/projects');
    await page.reload();
    await expect(page.getByRole('heading', { name: 'Projects' })).toBeVisible();
    await page.getByRole('button', { name: 'Account menu' }).click();
    await page.getByRole('menuitem', { name: 'Sign out' }).click();
    await expect(page).toHaveURL(/\/sign-in$/);
    await page.goto('/projects');
    await expect(page).toHaveURL(/\/sign-in$/);
    expect(await db.session.count()).toBe(0);
  });
});
