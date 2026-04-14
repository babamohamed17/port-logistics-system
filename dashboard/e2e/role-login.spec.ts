import { expect, test } from '@playwright/test';
import { loginViaApiAndSeedStorage } from './helpers/auth';

test('role login smoke: admin can open governance', async ({ page }) => {
  const ok = await loginViaApiAndSeedStorage(page, 'ADMIN');
  test.skip(!ok, 'Missing E2E admin credentials env vars.');

  await page.goto('/admin-governance');
  await expect(page.getByText('Admin Governance')).toBeVisible();
});

test('role login smoke: client is redirected to client home', async ({ page }) => {
  const ok = await loginViaApiAndSeedStorage(page, 'CLIENT');
  test.skip(!ok, 'Missing E2E client credentials env vars.');

  await page.goto('/');
  await expect(page).toHaveURL(/client-home/);
  await expect(page.getByText('Client Home')).toBeVisible();
});
