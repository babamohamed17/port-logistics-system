import { expect, test } from '@playwright/test';
import { loginViaApiAndSeedStorage } from './helpers/auth';

test('admin governance: core sections and controls are visible', async ({ page }) => {
  const ok = await loginViaApiAndSeedStorage(page, 'ADMIN');
  test.skip(!ok, 'Missing E2E admin credentials env vars.');

  await page.goto('/admin-governance');

  await expect(page.getByText('Admin Governance')).toBeVisible();
  await expect(page.getByText('User approvals')).toBeVisible();
  await expect(page.getByText('Role change audit')).toBeVisible();
  await expect(page.getByText('Client-user mapping checks')).toBeVisible();
  await expect(page.getByText('Cross-client KPIs')).toBeVisible();
  await expect(page.getByText('Throughput trends (last 14 days)')).toBeVisible();
  await expect(page.getByText('Occupancy by zone')).toBeVisible();
  await expect(page.getByText('Policy controls')).toBeVisible();
});

test('admin governance: filter, paging and export controls are available', async ({ page }) => {
  const ok = await loginViaApiAndSeedStorage(page, 'ADMIN');
  test.skip(!ok, 'Missing E2E admin credentials env vars.');

  await page.goto('/admin-governance');

  const auditSearch = page.getByLabel('Search user / role / changed by');
  await expect(auditSearch).toBeVisible();
  await auditSearch.fill('admin');

  const mappingSearch = page.getByLabel('Search username');
  await expect(mappingSearch).toBeVisible();
  await mappingSearch.fill('client');

  await expect(page.getByRole('button', { name: 'Export CSV' }).first()).toBeVisible();
  await expect(page.getByRole('button', { name: 'Save policy controls' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Prev' }).first()).toBeVisible();
  await expect(page.getByRole('button', { name: 'Next' }).first()).toBeVisible();
});

test('admin governance: policy controls can be saved', async ({ page }) => {
  const ok = await loginViaApiAndSeedStorage(page, 'ADMIN');
  test.skip(!ok, 'Missing E2E admin credentials env vars.');

  await page.goto('/admin-governance');

  const maxDwellInput = page.getByLabel('Max dwell threshold (hours)');
  await expect(maxDwellInput).toBeVisible();
  await maxDwellInput.fill('200');
  await page.getByRole('button', { name: 'Save policy controls' }).click();

  await expect(page.getByText('Policy controls saved.')).toBeVisible();
});

