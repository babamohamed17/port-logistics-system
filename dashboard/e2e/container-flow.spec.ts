import { expect, test } from '@playwright/test';
import { loginViaApiAndSeedStorage } from './helpers/auth';

test('container flow smoke: client can open detail and create request from container page', async ({ page }) => {
  const ok = await loginViaApiAndSeedStorage(page, 'CLIENT');
  test.skip(!ok, 'Missing E2E client credentials env vars.');

  await page.goto('/client-container-detail');
  await expect(page.getByText('Container Detail')).toBeVisible();
  await page.getByLabel('Container number').fill(process.env.E2E_CONTAINER_NUMBER || 'MSCU1234567');
  await page.getByRole('button', { name: 'Search' }).click();

  const requestBtn = page.getByRole('button', { name: 'Request pickup/gate-out' });
  if (await requestBtn.isVisible()) {
    await requestBtn.click();
    await expect(page.getByText('Pickup request created successfully.')).toBeVisible();
  }
});
