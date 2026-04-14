import { expect, test } from '@playwright/test';
import { loginViaApiAndSeedStorage } from './helpers/auth';

test('request lifecycle smoke: client creates and agent processes', async ({ browser }) => {
  const clientCtx = await browser.newContext();
  const clientPage = await clientCtx.newPage();
  const clientOk = await loginViaApiAndSeedStorage(clientPage, 'CLIENT');
  test.skip(!clientOk, 'Missing E2E client credentials env vars.');

  await clientPage.goto('/client-requests');
  await clientPage.getByLabel('Request type').click();
  await clientPage.getByRole('option', { name: 'PICKUP' }).click();
  await clientPage.getByLabel('Reason').fill('E2E request lifecycle test');
  await clientPage.getByRole('button', { name: 'Submit request' }).click();
  await expect(clientPage.getByText('Request submitted successfully.')).toBeVisible();
  await clientCtx.close();

  const agentCtx = await browser.newContext();
  const agentPage = await agentCtx.newPage();
  const agentOk = await loginViaApiAndSeedStorage(agentPage, 'AGENT');
  test.skip(!agentOk, 'Missing E2E agent credentials env vars.');

  await agentPage.goto('/agent-queue');
  await expect(agentPage.getByText('Pending requests from clients')).toBeVisible();
  const processButtons = agentPage.getByRole('button', { name: 'Process' });
  const count = await processButtons.count();
  expect(count).toBeGreaterThan(0);
  await processButtons.first().click();
  await agentPage.getByRole('combobox').first().click();
  await agentPage.getByRole('option', { name: 'IN_PROGRESS' }).click();
  await agentPage.getByRole('button', { name: 'Update status' }).click();
  await expect(agentPage.getByText(/updated to IN_PROGRESS/)).toBeVisible();
  await agentCtx.close();
});
