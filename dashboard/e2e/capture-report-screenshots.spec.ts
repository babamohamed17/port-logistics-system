/**
 * Captures dashboard screenshots for docs/rapport/chapitre06 (section 6.5).
 *
 * Prerequisites:
 *   docker compose up -d  (+ seed-auth.sql / seed-data.sql if empty)
 *   npm run dev  (dashboard on http://localhost:5173)
 *
 * Run from dashboard/:
 *   $env:E2E_ADMIN_USER='admin'; $env:E2E_ADMIN_PASS='password'
 *   $env:E2E_CLIENT_USER='client1'; $env:E2E_CLIENT_PASS='password'
 *   npx playwright test capture-report-screenshots.spec.ts
 */
import { test, expect } from '@playwright/test';
import * as fs from 'fs';
import * as path from 'path';
import { fileURLToPath } from 'url';
import { loginViaApiAndSeedStorage } from './helpers/auth';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const OUT_DIR = path.resolve(__dirname, '../../docs/rapport/images/screenshots');

const VIEWPORT = { width: 1440, height: 900 };

async function seedFrench(page: import('@playwright/test').Page) {
  await page.addInitScript(() => {
    localStorage.setItem('port-logistics-lang', 'fr');
  });
}

async function gotoAndShot(
  page: import('@playwright/test').Page,
  route: string,
  filename: string,
  waitFor?: string | RegExp,
) {
  await page.setViewportSize(VIEWPORT);
  await page.goto(route, { waitUntil: 'domcontentloaded' });
  if (waitFor) {
    await expect(page.getByText(waitFor).first()).toBeVisible({ timeout: 25_000 });
  } else {
    await page.waitForTimeout(1200);
  }
  const outPath = path.join(OUT_DIR, filename);
  await page.screenshot({ path: outPath, fullPage: false });
  console.log(`Wrote ${outPath}`);
}

test.describe.configure({ mode: 'serial' });

test('capture report UI screenshots', async ({ page }) => {
  test.setTimeout(600_000);
  fs.mkdirSync(OUT_DIR, { recursive: true });

  await seedFrench(page);

  const adminOk = await loginViaApiAndSeedStorage(page, 'ADMIN');
  test.skip(!adminOk, 'Set E2E_ADMIN_USER and E2E_ADMIN_PASS (default: admin / password)');

  const adminPages: { route: string; file: string; wait: string | RegExp }[] = [
    { route: '/', file: 'admin-dashboard.png', wait: /Tableau de bord|Dashboard/ },
    { route: '/operations', file: 'admin-operations.png', wait: /Opérations|Operations/ },
    { route: '/containers', file: 'admin-containers.png', wait: /Gestion des conteneurs|Container Management/ },
    { route: '/vessels', file: 'admin-vessel-schedule.png', wait: /Plan des navires|Vessel Schedule/ },
    { route: '/vessel-management', file: 'admin-vessel-management.png', wait: /Gestion des navires|Vessel Management/ },
    { route: '/yard', file: 'admin-yard.png', wait: /Emplacements de parc|Yard|parc/ },
    { route: '/movements', file: 'admin-movements.png', wait: /Historique des mouvements|Movement History/ },
    { route: '/clients', file: 'admin-clients.png', wait: /Gestion des clients|Client Management/ },
    { route: '/reports', file: 'admin-reports.png', wait: /Rapports|Reports/ },
    { route: '/agent-queue', file: 'admin-operations-queue.png', wait: /File des opérations|Operations Queue|Agent Queue/ },
    { route: '/admin-governance', file: 'admin-governance.png', wait: /Gouvernance|Governance/ },
    { route: '/user-management', file: 'admin-user-management.png', wait: /Gestion des utilisateurs|User Management/ },
  ];

  for (const p of adminPages) {
    await gotoAndShot(page, p.route, p.file, p.wait);
  }

  const clientOk = await loginViaApiAndSeedStorage(page, 'CLIENT');
  test.skip(!clientOk, 'Set E2E_CLIENT_USER and E2E_CLIENT_PASS (default: client1 / password)');

  await gotoAndShot(page, '/yard', 'client-yard.png', /Emplacements de parc|Yard|parc/);

  await page.goto('/client-container-detail', { waitUntil: 'networkidle' });
  await page.getByLabel(/Container number|Numéro de conteneur/i).fill('MSCU1234567');
  await page.getByText(/Search|Rechercher/i).first().click();
  await expect(page.getByText('MSCU1234567').first()).toBeVisible({ timeout: 20_000 });
  await page.waitForTimeout(800);
  await page.screenshot({ path: path.join(OUT_DIR, 'client-container-detail.png'), fullPage: false });

  await gotoAndShot(page, '/client-requests', 'client-requests.png', /Demandes client|Client Requests/);
});
